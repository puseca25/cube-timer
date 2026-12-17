// Cube timer: GAN Smart Timer bridge (native helper for the desktop app).
// Talks to the timer through Windows' own Bluetooth LE and prints S / F / C / N hex / D / E lines.
// It only listens: it never writes anything to the timer.
using System;
using System.Threading;
using Windows.Foundation;
using Windows.Storage.Streams;
using Windows.Devices.Bluetooth;
using Windows.Devices.Bluetooth.Advertisement;
using Windows.Devices.Bluetooth.GenericAttributeProfile;
using Windows.Devices.Radios;

public static class GanBridge {
  static readonly Guid SVC = new Guid("0000fff0-0000-1000-8000-00805f9b34fb");
  static readonly Guid STATE = new Guid("0000fff5-0000-1000-8000-00805f9b34fb");
  static readonly object L = new object();
  static void Out(string s) { lock (L) { Console.Out.WriteLine(s); Console.Out.Flush(); } }
  static T W<T>(IAsyncOperation<T> op, int ms) {
    var ev = new ManualResetEvent(false);
    op.Completed = (o, s) => ev.Set();
    if (!ev.WaitOne(ms)) { try { op.Cancel(); } catch (Exception) { } throw new TimeoutException("the timer did not answer in time"); }
    if (op.Status == AsyncStatus.Error) throw new Exception(op.ErrorCode != null ? op.ErrorCode.Message : "failed");
    if (op.Status != AsyncStatus.Completed) throw new Exception("cancelled");
    return op.GetResults();
  }
  static string Hex(IBuffer b) {
    var a = new byte[b.Length];
    DataReader.FromBuffer(b).ReadBytes(a);
    return BitConverter.ToString(a).Replace("-", "");
  }
  static string Msg(Exception e) {
    while (e.InnerException != null) e = e.InnerException;
    var m = (e.Message ?? "error").Split('\n')[0].Trim();
    return m.Length > 160 ? m.Substring(0, 160) : m;
  }
  static string Clean(string s) { return (s ?? "").Replace(' ', '_').Replace('\r', '_').Replace('\n', '_'); }

  public static void Run(ulong want, bool dbg) {
    bool warned = false;
    while (true) {
      try {
        var radios = W(Radio.GetRadiosAsync(), 5000);
        bool any = false, on = false;
        foreach (var r in radios) if (r.Kind == RadioKind.Bluetooth) { any = true; if (r.State == RadioState.On) on = true; }
        if (!any) { Out("E nobt"); return; }
        if (!on) { if (!warned) Out("E btoff"); warned = true; Thread.Sleep(3000); continue; }
      } catch (Exception) { }
      warned = false;
      ulong addr = Scan(want, dbg);
      if (dbg) return;
      if (addr == 0) { Thread.Sleep(2000); continue; }
      Session(addr);
      Thread.Sleep(1500);
    }
  }

  static ulong Scan(ulong want, bool dbg) {
    Out("S");
    var done = new ManualResetEvent(false);
    ulong hit = 0; string nm = "";
    var w = new BluetoothLEAdvertisementWatcher();
    w.ScanningMode = BluetoothLEScanningMode.Active;
    w.Received += (s, a) => {
      string n = a.Advertisement.LocalName ?? "";
      if (dbg && n.Length > 0) Out("A " + a.BluetoothAddress.ToString("X12") + " " + Clean(n));
      if (hit != 0) return;
      if ((want != 0 && a.BluetoothAddress == want) || n.StartsWith("GAN", StringComparison.OrdinalIgnoreCase)) {
        hit = a.BluetoothAddress; nm = n; done.Set();
      }
    };
    w.Stopped += (s, a) => { done.Set(); };
    w.Start();
    done.WaitOne(dbg ? 8000 : Timeout.Infinite);
    var status = w.Status;
    try { w.Stop(); } catch (Exception) { }
    if (hit == 0 && status == BluetoothLEAdvertisementWatcherStatus.Aborted) { Out("E scan stopped"); Thread.Sleep(3000); }
    if (hit != 0) Out("F " + hit.ToString("X12") + " " + Clean(nm));
    return hit;
  }

  static void Session(ulong addr) {
    BluetoothLEDevice dev = null; GattSession ses = null;
    var gone = new ManualResetEvent(false);
    try {
      dev = W(BluetoothLEDevice.FromBluetoothAddressAsync(addr), 15000);
      if (dev == null) throw new Exception("the timer was not found");
      try { ses = W(GattSession.FromDeviceIdAsync(dev.BluetoothDeviceId), 10000); ses.MaintainConnection = true; } catch (Exception) { }
      var sr = W(dev.GetGattServicesForUuidAsync(SVC, BluetoothCacheMode.Uncached), 20000);
      if (sr.Status != GattCommunicationStatus.Success || sr.Services.Count == 0) throw new Exception("timer service: " + sr.Status);
      var cr = W(sr.Services[0].GetCharacteristicsForUuidAsync(STATE, BluetoothCacheMode.Uncached), 15000);
      if (cr.Status != GattCommunicationStatus.Success || cr.Characteristics.Count == 0) throw new Exception("timer state: " + cr.Status);
      var ch = cr.Characteristics[0];
      ch.ValueChanged += (s, a) => { Out("N " + Hex(a.CharacteristicValue)); };
      var st = W(ch.WriteClientCharacteristicConfigurationDescriptorAsync(GattClientCharacteristicConfigurationDescriptorValue.Notify), 15000);
      if (st != GattCommunicationStatus.Success) throw new Exception("notifications: " + st);
      dev.ConnectionStatusChanged += (s, a) => { if (s.ConnectionStatus == BluetoothConnectionStatus.Disconnected) gone.Set(); };
      Out("C " + addr.ToString("X12") + " " + Clean(dev.Name));
      while (true) {
        gone.WaitOne(3000);
        if (dev.ConnectionStatus == BluetoothConnectionStatus.Disconnected) {
          Thread.Sleep(2000);
          if (dev.ConnectionStatus == BluetoothConnectionStatus.Disconnected) break;
        }
        gone.Reset();
        GC.KeepAlive(ch);
      }
    } catch (Exception e) { Out("E " + Msg(e)); }
    Out("D");
    try { if (ses != null) ses.Dispose(); } catch (Exception) { }
    try { if (dev != null) dev.Dispose(); } catch (Exception) { }
  }
}
public static class Program {
  // gan-bridge.exe [address-hex] [--probe]
  public static int Main(string[] args) {
    ulong want = 0; bool probe = false;
    foreach (var a in args) {
      if (a == "--probe") probe = true;
      else { try { want = Convert.ToUInt64(a, 16); } catch (Exception) { } }
    }
    try { GanBridge.Run(want, probe); } catch (Exception e) { Console.Out.WriteLine("E " + e.Message.Split('\n')[0]); Console.Out.Flush(); return 1; }
    return 0;
  }
}