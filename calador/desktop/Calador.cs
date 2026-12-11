using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("칼라도르 · 대륙과 강호")]
[assembly: AssemblyProduct("Calador")]
[assembly: AssemblyVersion("0.4.0.0")]
[assembly: AssemblyFileVersion("0.4.0.0")]

internal sealed class GameWindow : Form
{
    private readonly WebView2 view = new WebView2();
    private const string GameOrigin = "https://calador.local/";

    public GameWindow()
    {
        Text = "칼라도르 · 대륙과 강호";
        ClientSize = new Size(1280, 790);
        MinimumSize = new Size(680, 520);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(17, 24, 30);
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        view.Dock = DockStyle.Fill;
        view.DefaultBackgroundColor = BackColor;
        Controls.Add(view);
        Shown += OpenGame;
    }

    private async void OpenGame(object sender, EventArgs args)
    {
        try
        {
            var game = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "web");
            if (!File.Exists(Path.Combine(game, "index.html")))
                throw new FileNotFoundException("ZIP의 모든 파일을 한 폴더에 풀어 주세요.");
            var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                    "Calador", "TurnRPG");
            var environment = await CoreWebView2Environment.CreateAsync(null, data);
            await view.EnsureCoreWebView2Async(environment);
            var core = view.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("calador.local", game, CoreWebView2HostResourceAccessKind.DenyCors);
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.AreDevToolsEnabled = false;
            core.NavigationStarting += (s,e) => {
                Uri uri;
                if (!Uri.TryCreate(e.Uri, UriKind.Absolute, out uri) ||
                    uri.Scheme != "https" || uri.Host != "calador.local") e.Cancel = true;
            };
            core.NewWindowRequested += (s,e) => e.Handled = true;
            core.Navigate(GameOrigin + "index.html");
        }
        catch (Exception error)
        {
            MessageBox.Show("게임을 열 수 없습니다. Microsoft Edge WebView2 Runtime과 압축 해제한 게임 폴더를 확인해 주세요.\n\n" +
                            error.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Information);
            Close();
        }
    }

    [STAThread]
    private static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new GameWindow());
    }
}
