use std::{
    fs,
    path::{Path, PathBuf},
    process::Command,
};
#[cfg(windows)]
pub fn launch(home: &Path, agent: &Path) -> Result<(), String> {
    use std::{env, os::windows::process::CommandExt};
    const CREATE_NEW_CONSOLE: u32 = 0x10;
    let dirs = env::split_paths(&env::var_os("PATH").unwrap_or_default()).collect();
    let mut cmd = command(home, agent, dirs, env::var_os("APPDATA").map(PathBuf::from))?;
    cmd.creation_flags(CREATE_NEW_CONSOLE)
        .spawn()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

fn npm_cli(package: &Path) -> Option<PathBuf> {
    let manifest: serde_json::Value =
        serde_json::from_slice(&fs::read(package.join("package.json")).ok()?).ok()?;
    let entry = manifest["bin"]["pi"].as_str()?;
    let entry = entry.strip_prefix("./").unwrap_or(entry);
    if !matches!(entry, "dist/bundle/cli.js" | "dist/cli.js") {
        return None;
    }
    let cli = package.join(entry);
    cli.is_file().then_some(cli)
}

fn command(
    home: &Path,
    agent: &Path,
    mut dirs: Vec<PathBuf>,
    appdata: Option<PathBuf>,
) -> Result<Command, String> {
    dirs.extend(appdata.map(|p| p.join("npm")));
    dirs.retain(|p| p.is_absolute());
    let node = dirs
        .iter()
        .map(|d| d.join("node.exe"))
        .find(|p| p.is_file());
    let managed = home.join(".pi/agent").join("bin");
    let launcher = managed.join("pi-launcher.js");
    let managed_cli = (managed.is_absolute()
        && managed.join("pi.cmd").is_file()
        && launcher.is_file()
        && home.join(".pi/agent/install/current-version").is_file())
    .then_some(launcher);
    let configure = |mut cmd: Command| {
        cmd.current_dir(home).env("PI_CODING_AGENT_DIR", agent);
        Ok(cmd)
    };
    for dir in dirs {
        let exe = dir.join("pi.exe");
        let cmd = if exe.is_file() {
            Command::new(exe)
        } else if let Some(node) = &node {
            let Some(cli) = managed_cli
                .as_ref()
                .filter(|_| dir == managed)
                .cloned()
                .or_else(|| {
                    ["@earendil-works", "@mariozechner"]
                        .iter()
                        .find_map(|scope| {
                            npm_cli(&dir.join("node_modules").join(scope).join("pi-coding-agent"))
                        })
                })
            else {
                continue;
            };
            let mut cmd = Command::new(node);
            cmd.arg(cli);
            cmd
        } else {
            continue;
        };
        return configure(cmd);
    }
    if let (Some(node), Some(cli)) = (node, managed_cli) {
        let mut cmd = Command::new(node);
        cmd.arg(cli);
        return configure(cmd);
    }
    Err("Pi not found".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn managed_launch() {
        let tmp = tempfile::tempdir().unwrap();
        let home = tmp.path().join("Pi User");
        let agent = home.join(".gentle-shell/agent");
        let root = home.join(".pi/agent");
        let bin = root.join("bin");
        let other = tmp.path().join("Program Files/nodejs");
        let node = other.join("node.exe");
        let launcher = bin.join("pi-launcher.js");
        for dir in [&bin, &other] {
            fs::create_dir_all(dir).unwrap();
            fs::write(dir.join("pi.ps1"), "").unwrap();
            fs::write(dir.join("pi-launcher.js"), "").unwrap();
        }
        fs::write(&node, "").unwrap();
        fs::write(other.join("pi.cmd"), "").unwrap();
        let resolve = || command(&home, &agent, vec![other.clone()], None);
        assert!(resolve().is_err());
        fs::write(bin.join("pi.cmd"), "").unwrap();
        assert!(resolve().is_err());
        fs::create_dir(root.join("install")).unwrap();
        fs::write(root.join("install/current-version"), "1.0.0").unwrap();
        let cmd = resolve().unwrap();
        assert_eq!(cmd.get_program(), node);
        assert_eq!(cmd.get_args().collect::<Vec<_>>(), [launcher.as_os_str()]);
        assert_eq!(cmd.get_current_dir(), Some(home.as_path()));
        assert_eq!(
            cmd.get_envs().collect::<Vec<_>>(),
            [(
                std::ffi::OsStr::new("PI_CODING_AGENT_DIR"),
                Some(agent.as_os_str())
            )]
        );
        let exe = other.join("pi.exe");
        fs::write(&exe, "").unwrap();
        assert_eq!(resolve().unwrap().get_program(), exe);
        let first = command(&home, &agent, vec![bin, other.clone()], None).unwrap();
        assert_eq!(first.get_program(), node);
    }
    #[test]
    fn npm_launch() {
        for (scope, entry) in [
            ("@earendil-works", "dist/bundle/cli.js"),
            ("@mariozechner", "dist/cli.js"),
        ] {
            let tmp = tempfile::tempdir().unwrap();
            let home = tmp.path();
            let agent = home.join("shared agent");
            let npm = home.join("npm");
            let package = npm.join("node_modules").join(scope).join("pi-coding-agent");
            let cli = package.join(entry);
            fs::create_dir_all(cli.parent().unwrap()).unwrap();
            fs::write(&cli, "").unwrap();
            let manifest = package.join("package.json");
            let node = home.join("node.exe");
            fs::write(&node, "").unwrap();
            fs::write(npm.join("pi.cmd"), "").unwrap();
            let resolve = || command(home, &agent, vec![home.to_owned()], Some(home.to_owned()));
            fs::write(&manifest, r#"{"bin":{"pi":"../cli.js"}}"#).unwrap();
            assert!(resolve().is_err());
            fs::write(
                manifest,
                serde_json::json!({"bin":{"pi":entry}}).to_string(),
            )
            .unwrap();
            let cmd = resolve().unwrap();
            assert_eq!(cmd.get_program(), node);
            assert_eq!(cmd.get_args().collect::<Vec<_>>(), [cli.as_os_str()]);
            assert_eq!(cmd.get_current_dir(), Some(home));
            assert_eq!(
                cmd.get_envs().collect::<Vec<_>>(),
                [(
                    std::ffi::OsStr::new("PI_CODING_AGENT_DIR"),
                    Some(agent.as_os_str())
                )]
            );
        }
    }
    #[test]
    fn executable_only_on_absolute_search_path() {
        let tmp = tempfile::tempdir().unwrap();
        let home = tmp.path();
        let exe = home.join("pi.exe");
        fs::write(&exe, "").unwrap();
        assert!(command(home, home, vec![".".into()], None).is_err());
        let cmd = command(home, home, vec![home.to_owned()], None).unwrap();
        assert_eq!(cmd.get_program(), exe);
        assert_eq!(cmd.get_args().count(), 0);
    }
}
