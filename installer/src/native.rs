use crate::hosts::{publish, Target, FILES};
use std::{fs, io, path::Path};

// Exact upstream 5.4.0 inputs (see catalog/LICENSE). Never apply a partial
// substitution to another version or invoke code supplied by the target.
const CATALOGS: [(&str, &str); 2] = [
    (
        "lib/provider-configs.ts",
        include_str!("../catalog/catalog.ts.txt"),
    ),
    (
        "runtime/provider-configs.mjs",
        include_str!("../catalog/catalog.mjs.txt"),
    ),
];
const PLUGIN: &str = "lib/gentle-omniroute";
const ENTRY: &str = "extensions/omniroute-provider.ts";
const EXPORT: &str = "export {default} from \"../lib/gentle-omniroute/omniroute.js\";\n";
fn patched(source: &str) -> String {
    let import = "import { createOmniRoute } from \"../lib/gentle-omniroute/omniroute.js\";\n";
    let start = if source.starts_with("// Generated") {
        source.find('\n').unwrap() + 1
    } else {
        0
    };
    let mut result=source.replace("return [createNanProviderConfig()];", "const providers = [createNanProviderConfig()];\n\ttry { providers.push(createOmniRoute().provider); } catch { /* Invalid URL: keep NaN available. */ }\n\treturn providers;");
    result.insert_str(start, import);
    result
}
fn matches(path: &Path, data: &[u8]) -> bool {
    path.symlink_metadata()
        .is_ok_and(|m| m.is_file() && m.len() == data.len() as u64)
        && fs::read(path).is_ok_and(|b| b == data)
}
fn status(root: &Path) -> &'static str {
    if !["lib", "runtime", "extensions"]
        .iter()
        .all(|d| root.join(d).symlink_metadata().is_ok_and(|m| m.is_dir()))
    {
        return "unsupported";
    }
    let manifest = fs::read(root.join("package.json"))
        .ok()
        .and_then(|b| serde_json::from_slice::<serde_json::Value>(&b).ok());
    if !manifest.is_some_and(|p| p["name"] == "gentle-pi" && p["version"] == "5.4.0") {
        return "unsupported";
    }
    let plugin = root.join(PLUGIN);
    if matches(&root.join(ENTRY), EXPORT.as_bytes())
        && plugin.symlink_metadata().is_ok_and(|m| m.is_dir())
        && FILES[1..].iter().all(|(n, b)| matches(&plugin.join(n), b))
        && CATALOGS
            .iter()
            .all(|(p, s)| matches(&root.join(p), patched(s).as_bytes()))
    {
        return "installed";
    }
    if [PLUGIN, ENTRY].iter().any(
        |p| !matches!(root.join(p).symlink_metadata(),Err(e) if e.kind()==io::ErrorKind::NotFound),
    ) {
        return "conflict";
    }
    if CATALOGS
        .iter()
        .all(|(p, s)| matches(&root.join(p), s.as_bytes()))
    {
        "ready"
    } else {
        "unsupported"
    }
}

pub fn describe(home: &Path, targets: &mut Vec<Target>) {
    if cfg!(windows) {
        return;
    }
    let base = home.join(".local/share/gshl");
    let Ok(root) = base.join("current").canonicalize() else {
        return;
    };
    if root.parent() != base.canonicalize().ok().as_deref()
        || !root
            .file_name()
            .is_some_and(|n| n.to_string_lossy().starts_with("release."))
    {
        return;
    }
    let Some(shell) = targets.iter_mut().find(|t| t.id == "shell") else {
        return;
    };
    if shell.state != "ready"
        || Path::new(&shell.path) != base.join("agent/extensions/gentle-omniroute")
    {
        return;
    }
    let state = status(&root);
    if state == "conflict" {
        shell.state = state.into();
        shell.path = root.display().to_string();
    }
    if let Some(gui) = targets.iter_mut().find(|t| t.id == "gpui") {
        gui.state = state.into();
        gui.path = root.display().to_string();
    }
    // A separate agent copy would register the provider twice and block GPUI.
    if matches!(state, "ready" | "installed") {
        targets.retain(|t| t.id != "shell");
    }
}

pub fn register(root: &Path) -> io::Result<()> {
    if status(root) != "ready" {
        return Err(io::Error::other("unsupported"));
    }
    let stage = tempfile::tempdir_in(root)?;
    let plugin = stage.path().join("plugin");
    fs::create_dir(&plugin)?;
    for (name, data) in &FILES[1..] {
        fs::write(plugin.join(name), data)?;
    }
    let entry = stage.path().join("entry");
    fs::write(&entry, EXPORT)?;
    for (path, source) in CATALOGS {
        let dest = stage.path().join(path);
        fs::create_dir(dest.parent().unwrap())?;
        fs::write(dest, patched(source))?;
    }
    publish(&plugin, &root.join(PLUGIN))?;
    let mut added = false;
    let mut changed = 0;
    let result = (|| {
        publish(&entry, &root.join(ENTRY))?;
        added = true;
        for (path, source) in CATALOGS {
            let target = root.join(path);
            if !matches(&target, source.as_bytes()) {
                return Err(io::Error::other("catalog changed"));
            }
            let backup = stage.path().join(path).with_extension("bak");
            fs::hard_link(&target, backup)?;
            fs::rename(stage.path().join(path), target)?;
            changed += 1;
        }
        if status(root) != "installed" {
            return Err(io::Error::other("registration incomplete"));
        }
        Ok(())
    })();
    if result.is_err() {
        for (path, _) in CATALOGS[..changed].iter().rev() {
            fs::rename(
                stage.path().join(path).with_extension("bak"),
                root.join(path),
            )?;
        }
        if added {
            fs::remove_file(root.join(ENTRY))?;
        }
        fs::rename(root.join(PLUGIN), plugin)?;
    }
    result
}
#[cfg(all(test, unix))]
mod tests {
    use super::*;
    use std::fs;
    #[test]
    fn catalog_and_extension_are_registered_together() {
        let home = tempfile::tempdir().unwrap();
        let base = home.path().join(".local/share/gshl");
        let root = base.join("release.fixture");
        for d in ["lib", "runtime", "extensions", "agent"] {
            fs::create_dir_all(root.join(d)).unwrap();
        }
        std::os::unix::fs::symlink(&root, base.join("current")).unwrap();
        fs::write(
            root.join("package.json"),
            r#"{"name":"gentle-pi","version":"5.4.0"}"#,
        )
        .unwrap();
        let mut targets = vec![
            Target {
                id: "shell".into(),
                path: base
                    .join("agent/extensions/gentle-omniroute")
                    .display()
                    .to_string(),
                state: "ready".into(),
            },
            Target {
                id: "gpui".into(),
                path: String::new(),
                state: "unsupported".into(),
            },
        ];
        describe(home.path(), &mut targets);
        assert_ne!(targets[1].state, "ready");
        assert!(register(&root).is_err());
        assert!(!root.join("lib/gentle-omniroute").exists());
        for (name, content) in [
            (
                "lib/provider-configs.ts",
                include_str!("../catalog/catalog.ts.txt"),
            ),
            (
                "runtime/provider-configs.mjs",
                include_str!("../catalog/catalog.mjs.txt"),
            ),
        ] {
            fs::write(root.join(name), content).unwrap();
        }
        let mut fresh = targets.clone();
        describe(home.path(), &mut targets);
        assert_eq!(
            targets.len(),
            1,
            "offering standalone Shell would hide GPUI after installation"
        );
        assert_eq!(targets[0].id, "gpui");
        assert_eq!(targets[0].state, "ready");
        register(&root).unwrap();
        assert!(root.join("extensions/omniroute-provider.ts").is_file());
        assert!(root.join("lib/gentle-omniroute/omniroute.js").is_file());
        assert!(
            fs::read_to_string(root.join("runtime/provider-configs.mjs"))
                .unwrap()
                .contains("createOmniRoute().provider")
        );
        describe(home.path(), &mut fresh);
        assert_eq!(fresh.len(), 1);
        assert_eq!(fresh[0].state, "installed");
        assert!(register(&root).is_err());
    }
}
