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
    for dir in dirs {
        let exe = dir.join("pi.exe");
        let mut cmd = if exe.is_file() {
            Command::new(exe)
        } else if let Some(node) = &node {
            let Some(cli) = ["@earendil-works", "@mariozechner"]
                .iter()
                .find_map(|scope| {
                    npm_cli(&dir.join("node_modules").join(scope).join("pi-coding-agent"))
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
        cmd.current_dir(home).env("PI_CODING_AGENT_DIR", agent);
        return Ok(cmd);
    }
    Err("Pi not found".into())
}

#[cfg(test)]
mod tests {
    use super::*;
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
