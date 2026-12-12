using System;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Windows.Forms;
class Tidebell {
 [STAThread]
 static int Main(string[] args){
  try {
   byte[] html;
   using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("tidebell.html"))
   using (var buffer = new MemoryStream()){
    stream.CopyTo(buffer);
    html = buffer.ToArray();
   }
   if(args.Length==2 && args[0]=="--verify")
    return File.ReadAllBytes(args[1]).SequenceEqual(html)?0:1;
   var dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Tidebell","1.1");
   Directory.CreateDirectory(dir);
   var path = Path.Combine(dir,"index.html");
   if (!File.Exists(path)) File.WriteAllBytes(path,html);
   else if(!File.ReadAllBytes(path).SequenceEqual(html)) throw new IOException("本地已有其他版本，请备份后移走 "+path);
   Process.Start(new ProcessStartInfo(path){UseShellExecute=true});
   return 0;
  } catch(Exception ex){
   MessageBox.Show(ex.Message,"Tidebell");return 1;
  }
 }
}
