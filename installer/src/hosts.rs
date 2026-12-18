use serde::Serialize;
use std::{
    fs,
    path::{Path, PathBuf},
};
#[derive(Serialize, Clone)]
pub struct Target {
    pub id: String,
    pub path: String,
    pub state: String,
}
struct Homes {
    windows: bool,
    home: PathBuf,
    pi: Option<PathBuf>,
    local: Option<PathBuf>,
}
pub(crate) const FILES: &[(&str, &[u8])] = &[
    ("index.js", b"export {default} from './omniroute.js';\n"),
    (
        "omniroute.js",
        include_bytes!("../../extensions/omniroute.js"),
    ),
    (
        "provider.js",
        include_bytes!("../../extensions/provider.js"),
    ),
    ("cache.js", include_bytes!("../../extensions/cache.js")),
    (
        "connection.js",
        include_bytes!("../../extensions/connection.js"),
    ),
    ("catalog.js", include_bytes!("../../extensions/catalog.js")),
];
fn target(id: &str, path: &Path, state: &str) -> Target {
    Target {
        id: id.into(),
        path: path.display().to_string(),
        state: state.into(),
    }
}
fn present(p: &Path) -> bool {
    !matches!(p.symlink_metadata(),Err(e) if e.kind()==std::io::ErrorKind::NotFound)
}
fn directory(p: &Path) -> bool {
    p.symlink_metadata().is_ok_and(|m| m.is_dir())
}
fn profile(id: &str, agent: &Path) -> Target {
    let ext = agent.join("extensions");
    let dest = ext.join("gentle-omniroute");
    let state = if !agent.is_absolute()
        || dest.to_str().is_none()
        || agent
            .components()
            .any(|c| matches!(c, std::path::Component::ParentDir))
    {
        "conflict"
    } else if !present(agent) {
        "missing"
    } else if !directory(agent)
        || (present(&ext) && !directory(&ext))
        || present(&ext.join("omniroute.js"))
    {
        "conflict"
    } else if !present(&dest) {
        "ready"
    } else if directory(&dest)
        && FILES.iter().all(|(name, data)| {
            let p = dest.join(name);
            p.symlink_metadata()
                .is_ok_and(|m| m.is_file() && m.len() == data.len() as u64)
                && fs::read(p).is_ok_and(|b| b == *data)
        })
    {
        "installed"
    } else {
        "conflict"
    };
    target(id, &dest, state)
}
impl Homes {
    fn current() -> Self {
        Self {
            windows: cfg!(windows),
            home: dirs::home_dir().unwrap_or_default(),
            pi: std::env::var_os("PI_CODING_AGENT_DIR").map(PathBuf::from),
            local: std::env::var_os("LOCALAPPDATA").map(PathBuf::from),
        }
    }
    fn targets(&self) -> Vec<Target> {
        let pi = profile(
            "pi",
            self.pi.as_deref().unwrap_or(&self.home.join(".pi/agent")),
        );
        if let Some(root) = self
            .local
            .as_ref()
            .map(|p| p.join("gentle-shell/install"))
            .filter(|p| p.is_absolute() && present(p))
        {
            return vec![
                pi,
                target("shell", &root, "managed"),
                target("gpui", &root, "managed"),
            ];
        }
        let a = self.home.join(".gentle-shell/agent");
        let b = self.home.join(".local/share/gshl/agent");
        let shell = match (present(&a), present(&b)) {
            (true, false) if self.windows => return vec![pi, profile("shared", &a)],
            (true, true) => target("shell", Path::new(""), "conflict"),
            (_, true) => profile("shell", &b),
            _ => profile("shell", &a),
        };
        vec![pi, shell, target("gpui", Path::new(""), "unsupported")]
    }
    #[cfg(any(windows, test))]
    fn configuration_agent(&self, id: &str) -> Result<PathBuf, String> {
        if id != "shared"
            || !self
                .targets()
                .iter()
                .any(|t| t.id == id && t.state == "installed")
        {
            return Err("not installed".into());
        }
        Ok(self.home.join(".gentle-shell/agent"))
    }
    fn install(&self, id: &str) -> Result<(), String> {
        let t = self
            .targets()
            .into_iter()
            .find(|t| t.id == id)
            .ok_or("unknown target")?;
        if t.state != "ready" {
            return Err(t.state);
        }
        let dest = Path::new(&t.path);
        let ext = dest.parent().ok_or("invalid extension path")?;
        if !present(ext) {
            fs::create_dir(ext).map_err(|e| e.to_string())?;
        }
        if !directory(ext) {
            return Err("conflict".into());
        }
        stage(ext, dest).map_err(|e| e.to_string())
    }
}
#[cfg(windows)]
pub fn configure(id: &str) -> Result<(), String> {
    let homes = Homes::current();
    let agent = homes.configuration_agent(id)?;
    crate::windows::launch(&homes.home, &agent)
}
pub fn detect() -> Vec<Target> {
    Homes::current().targets()
}
pub fn install(id: &str) -> Result<(), String> {
    Homes::current().install(id)
}
fn stage(ext: &Path, dest: &Path) -> std::io::Result<()> {
    // Stage outside the scanned extension directory so incomplete code cannot load.
    let dir = tempfile::Builder::new()
        .prefix(".omniroute-")
        .tempdir_in(ext.parent().unwrap())?;
    for (name, bytes) in FILES {
        use std::io::Write;
        fs::File::create_new(dir.path().join(name))?.write_all(bytes)?;
    }
    publish(dir.path(), dest)?;
    let _ = dir.keep();
    Ok(())
}
// Standard Unix rename can replace an existing empty directory.
#[cfg(any(target_os = "linux", target_os = "macos"))]
pub(crate) fn publish(from: &Path, to: &Path) -> std::io::Result<()> {
    use std::{
        ffi::{c_char, CString},
        os::unix::ffi::OsStrExt,
    };
    let from = CString::new(from.as_os_str().as_bytes())?;
    let to = CString::new(to.as_os_str().as_bytes())?;
    #[cfg(target_os = "linux")]
    let result = {
        extern "C" {
            fn renameat2(
                fd: i32,
                from: *const c_char,
                fd2: i32,
                to: *const c_char,
                flags: u32,
            ) -> i32;
        }
        // AT_FDCWD, RENAME_NOREPLACE; both strings live through the call.
        unsafe { renameat2(-100, from.as_ptr(), -100, to.as_ptr(), 1) }
    };
    #[cfg(target_os = "macos")]
    let result = {
        extern "C" {
            fn renamex_np(from: *const c_char, to: *const c_char, flags: u32) -> i32;
        }
        // RENAME_EXCL; both strings live through the call.
        unsafe { renamex_np(from.as_ptr(), to.as_ptr(), 4) }
    };
    if result == 0 {
        Ok(())
    } else {
        Err(std::io::Error::last_os_error())
    }
}
#[cfg(windows)]
pub(crate) fn publish(from: &Path, to: &Path) -> std::io::Result<()> {
    fs::rename(from, to)
}
#[cfg(test)]
mod tests {
    use super::*;
    fn fixture() -> (tempfile::TempDir, Homes) {
        let tmp = tempfile::tempdir().unwrap();
        let home = tmp.path().to_owned();
        (
            tmp,
            Homes {
                windows: false,
                home,
                pi: None,
                local: None,
            },
        )
    }
    #[test]
    fn windows_shared() {
        let (_tmp, mut h) = fixture();
        h.windows = true;
        assert!(h.install("shared").is_err());
        let agent = h.home.join(".gentle-shell/agent");
        fs::create_dir_all(&agent).unwrap();
        let rows = h.targets();
        assert_eq!(
            rows.iter().map(|t| t.id.as_str()).collect::<Vec<_>>(),
            ["pi", "shared"]
        );
        assert!(h.install("shell").is_err());
        assert!(h.configuration_agent("shared").is_err());
        h.install("shared").unwrap();
        assert_eq!(h.configuration_agent("shared").unwrap(), agent);
        for id in ["pi", "shell", "gpui", "../shared"] {
            assert!(h.configuration_agent(id).is_err());
        }
        fs::write(
            agent.join("extensions/gentle-omniroute/cache.js"),
            "modified",
        )
        .unwrap();
        assert!(h.configuration_agent("shared").is_err());
        fs::create_dir_all(h.home.join(".local/share/gshl/agent")).unwrap();
        assert_eq!(h.targets()[1].id, "shell");
        assert_eq!(h.targets()[1].state, "conflict");
        h.local = Some(h.home.clone());
        fs::create_dir_all(h.home.join("gentle-shell/install")).unwrap();
        assert_eq!(h.targets()[1].state, "managed");
        assert!(h.install("shared").is_err());
    }
    #[test]
    fn pi_override_and_preservation() {
        let (_tmp, mut h) = fixture();
        let default = h.home.join(".pi/agent");
        fs::create_dir_all(&default).unwrap();
        assert_eq!(h.targets()[0].state, "ready");
        let agent = h.home.join("custom");
        h.pi = Some(agent.clone());
        assert_eq!(h.targets()[0].state, "missing");
        fs::create_dir(&agent).unwrap();
        assert!(h.install("../custom").is_err());
        assert!(!agent.join("extensions").exists());
        h.install("pi").unwrap();
        assert!(!default.join("extensions").exists());
        let dst = agent.join("extensions/gentle-omniroute");
        assert_eq!(
            fs::read_to_string(dst.join("index.js")).unwrap(),
            "export {default} from './omniroute.js';\n"
        );
        assert_eq!(h.targets()[0].state, "installed");
        let file = dst.join("cache.js");
        fs::write(&file, "custom").unwrap();
        assert_eq!(h.targets()[0].state, "conflict");
        assert!(h.install("pi").is_err());
        assert_eq!(fs::read_to_string(file).unwrap(), "custom");
    }
    #[test]
    fn shell_profiles() {
        for name in [".gentle-shell/agent", ".local/share/gshl/agent"] {
            let (_tmp, h) = fixture();
            let agent = h.home.join(name);
            fs::create_dir_all(&agent).unwrap();
            assert_eq!(h.targets()[1].state, "ready");
            h.install("shell").unwrap();
            assert_eq!(h.targets()[1].state, "installed");
            assert_eq!(h.targets()[2].state, "unsupported");
            assert!(h.install("gpui").is_err());
        }
    }
    #[test]
    fn ambiguous_and_managed() {
        let (_tmp, mut h) = fixture();
        for name in [".gentle-shell/agent", ".local/share/gshl/agent"] {
            fs::create_dir_all(h.home.join(name)).unwrap();
        }
        assert_eq!(h.targets()[1].state, "conflict");
        assert!(h.install("shell").is_err());
        h.local = Some(h.home.clone());
        fs::create_dir_all(h.home.join("gentle-shell/install")).unwrap();
        for t in &h.targets()[1..] {
            assert_eq!(t.state, "managed");
            assert!(h.install(&t.id).is_err());
        }
        for name in [".gentle-shell/agent", ".local/share/gshl/agent"] {
            assert!(!h.home.join(name).join("extensions").exists());
        }
    }
}
