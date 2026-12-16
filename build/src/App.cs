using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Cs2CaseTycoon
{
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            try
            {
                Application.Run(new MainForm());
            }
            catch (Exception ex)
            {
                MessageBox.Show("Не удалось запустить игру.\n\n" + ex.Message,
                    "CS2 Case Tycoon", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }

    public class MainForm : Form
    {
        private WebView2 web;
        private string appDir;
        private bool fullscreen = false;
        private FormBorderStyle prevBorder;
        private FormWindowState prevState;
        private Rectangle prevBounds;

        // для перетаскивания окна за titlebar
        private const int WM_NCLBUTTONDOWN = 0xA1;
        private const int HTCAPTION = 0x2;

        [DllImport("user32.dll")]
        private static extern bool ReleaseCapture();
        [DllImport("user32.dll")]
        private static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);

        public MainForm()
        {
            appDir = Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location);

            Text = "CS2 Case Tycoon";
            MinimumSize = new Size(1100, 700);
            Size = new Size(1500, 950);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(13, 15, 20);
            ForeColor = Color.White;
            FormBorderStyle = FormBorderStyle.None;
            DoubleBuffered = true;
            try
            {
                Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            }
            catch { }

            web = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.FromArgb(13, 15, 20),
                TabStop = false,
            };
            Controls.Add(web);

            Load += OnLoadForm;
        }

        public void ToggleFullscreen()
        {
            if (!fullscreen)
            {
                prevBorder = FormBorderStyle;
                prevState = WindowState;
                prevBounds = Bounds;

                if (WindowState == FormWindowState.Maximized) WindowState = FormWindowState.Normal;
                FormBorderStyle = FormBorderStyle.None;
                WindowState = FormWindowState.Maximized;

                // перекрываем панель задач — настоящий полный экран
                Rectangle screen = Screen.FromControl(this).Bounds;
                Bounds = screen;

                fullscreen = true;
            }
            else
            {
                FormBorderStyle = prevBorder;
                WindowState = FormWindowState.Normal;
                Bounds = prevBounds;
                if (prevState == FormWindowState.Maximized) WindowState = FormWindowState.Maximized;
                fullscreen = false;
            }
            NotifyFullscreen();
        }

        private void NotifyFullscreen()
        {
            try
            {
                if (web != null && web.CoreWebView2 != null)
                    web.CoreWebView2.PostWebMessageAsString(fullscreen ? "state:fullscreen" : "state:windowed");
            }
            catch { }
        }

        private async void OnLoadForm(object sender, EventArgs e)
        {
            try
            {
                var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "CS2CaseTycoon", "WebView2"));
                await web.EnsureCoreWebView2Async(env);

                var s = web.CoreWebView2.Settings;
                s.AreDefaultContextMenusEnabled = false;
                s.AreDevToolsEnabled = false;
                s.IsStatusBarEnabled = false;
                s.IsZoomControlEnabled = false;
                s.AreBrowserAcceleratorKeysEnabled = false;
                s.IsPasswordAutosaveEnabled = false;
                s.IsGeneralAutofillEnabled = false;

                web.CoreWebView2.WebMessageReceived += OnWebMessage;
                web.CoreWebView2.NewWindowRequested += (o, ev) => { ev.Handled = true; };

                // отдаём локальные файлы через виртуальный хост
                web.CoreWebView2.SetVirtualHostNameToFolderMapping(
                    "game.local", Path.Combine(appDir, "www"),
                    CoreWebView2HostResourceAccessKind.Allow);

                web.CoreWebView2.Navigate("https://game.local/index.html");
            }
            catch (Exception ex)
            {
                MessageBox.Show("Не удалось инициализировать WebView2.\n\n" + ex.Message +
                    "\n\nУстановите Microsoft Edge WebView2 Runtime.",
                    "CS2 Case Tycoon", MessageBoxButtons.OK, MessageBoxIcon.Error);
                Close();
            }
        }

        private void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try
            {
                string action = null;
                try { action = e.TryGetWebMessageAsString(); } catch { }
                if (action == null)
                {
                    // сообщение могло прийти объектом { "action": "..." } — достаём регуляркой
                    try
                    {
                        string json = e.WebMessageAsJson;
                        var m = System.Text.RegularExpressions.Regex.Match(
                            json, "\"action\"\\s*:\\s*\"([^\"]+)\"");
                        if (m.Success) action = m.Groups[1].Value;
                    }
                    catch { }
                }
                if (action == null) return;

                if (action.Contains("minimize")) WindowState = FormWindowState.Minimized;
                else if (action.Contains("fullscreen")) ToggleFullscreen();
                else if (action.Contains("maximize"))
                    WindowState = WindowState == FormWindowState.Maximized
                        ? FormWindowState.Normal : FormWindowState.Maximized;
                else if (action.Contains("close")) Close();
                else if (action.Contains("drag"))
                {
                    ReleaseCapture();
                    SendMessage(Handle, WM_NCLBUTTONDOWN, (IntPtr)HTCAPTION, IntPtr.Zero);
                }
            }
            catch { }
        }

        protected override void WndProc(ref Message m)
        {
            const int WM_NCHITTEST = 0x84;
            const int HTCLIENT = 1;
            const int HTLEFT = 10, HTRIGHT = 11, HTTOP = 12, HTTOPLEFT = 13,
                      HTTOPRIGHT = 14, HTBOTTOM = 15, HTBOTTOMLEFT = 16,
                      HTBOTTOMRIGHT = 17;
            const int resizeBorder = 6;

            base.WndProc(ref m);
            if (m.Msg == WM_NCHITTEST)
            {
                if (fullscreen) { m.Result = (IntPtr)HTCLIENT; return; }
                var pos = PointToClient(new Point(m.LParam.ToInt32()));
                bool left = pos.X <= resizeBorder;
                bool right = pos.X >= ClientSize.Width - resizeBorder;
                bool top = pos.Y <= resizeBorder;
                bool bottom = pos.Y >= ClientSize.Height - resizeBorder;

                if (top && left) m.Result = (IntPtr)HTTOPLEFT;
                else if (top && right) m.Result = (IntPtr)HTTOPRIGHT;
                else if (bottom && left) m.Result = (IntPtr)HTBOTTOMLEFT;
                else if (bottom && right) m.Result = (IntPtr)HTBOTTOMRIGHT;
                else if (left) m.Result = (IntPtr)HTLEFT;
                else if (right) m.Result = (IntPtr)HTRIGHT;
                else if (top) m.Result = (IntPtr)HTTOP;
                else if (bottom) m.Result = (IntPtr)HTBOTTOM;
                else if (pos.Y <= 36) m.Result = (IntPtr)HTCAPTION;   // за titlebar можно тащить
                else m.Result = (IntPtr)HTCLIENT;
            }
        }
    }
}
