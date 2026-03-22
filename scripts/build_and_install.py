#!/usr/bin/env python3
"""
Obsidian Plugin Build and Install Script

This script builds the plugin and installs it to the current Obsidian vault.
"""

import os
import json
import shutil
import subprocess
import argparse
from pathlib import Path


def find_vault_root(start_path: str = None) -> str:
    """Find the Obsidian vault root by looking for .obsidian folder."""
    current = Path(start_path or os.getcwd())
    
    while current != current.parent:
        obsidian_dir = current / ".obsidian"
        if obsidian_dir.exists() and obsidian_dir.is_dir():
            return str(current)
        current = current.parent
    
    raise RuntimeError("Could not find Obsidian vault root (no .obsidian folder found)")


def build_plugin(plugin_dir: str) -> bool:
    """Build the plugin using npm."""
    try:
        # Check if node_modules exists
        node_modules = Path(plugin_dir) / "node_modules"
        if not node_modules.exists():
            print("Installing dependencies...")
            subprocess.run(["npm", "install"], cwd=plugin_dir, check=True)
        
        # Build the plugin
        print("Building plugin...")
        subprocess.run(["npm", "run", "build"], cwd=plugin_dir, check=True)
        
        # Verify build output
        main_js = Path(plugin_dir) / "main.js"
        if not main_js.exists():
            raise RuntimeError("Build failed: main.js not found")
        
        print("✓ Build successful")
        return True
        
    except subprocess.CalledProcessError as e:
        print(f"✗ Build failed: {e}")
        return False


def install_plugin(plugin_dir: str, vault_dir: str = None) -> str:
    """Install the plugin to the Obsidian vault."""
    
    plugin_dir = Path(plugin_dir)
    
    # Read manifest to get plugin ID
    manifest_path = plugin_dir / "manifest.json"
    if not manifest_path.exists():
        raise RuntimeError("manifest.json not found in plugin directory")
    
    with open(manifest_path, "r", encoding="utf-8") as f:
        manifest = json.load(f)
    
    plugin_id = manifest.get("id")
    if not plugin_id:
        raise RuntimeError("Plugin ID not found in manifest.json")
    
    # Find vault root if not specified
    if vault_dir is None:
        vault_dir = find_vault_root(str(plugin_dir.parent))
    
    # Create plugin directory in vault
    vault_plugins_dir = Path(vault_dir) / ".obsidian" / "plugins" / plugin_id
    vault_plugins_dir.mkdir(parents=True, exist_ok=True)
    
    # Copy essential files
    files_to_copy = ["main.js", "manifest.json", "styles.css", "data.json"]
    
    for filename in files_to_copy:
        src = plugin_dir / filename
        if src.exists():
            dst = vault_plugins_dir / filename
            shutil.copy2(src, dst)
            print(f"✓ Copied {filename}")
    
    return str(vault_plugins_dir)


def main():
    parser = argparse.ArgumentParser(description="Build and install Obsidian plugin")
    parser.add_argument("--plugin-dir", default=".", help="Plugin directory")
    parser.add_argument("--vault-dir", default=None, help="Vault directory (auto-detect if not specified)")
    parser.add_argument("--build-only", action="store_true", help="Only build, don't install")
    parser.add_argument("--install-only", action="store_true", help="Only install, don't build")
    
    args = parser.parse_args()
    
    plugin_dir = os.path.abspath(args.plugin_dir)
    
    if not args.install_only:
        if not build_plugin(plugin_dir):
            return 1
    
    if not args.build_only:
        try:
            install_dir = install_plugin(plugin_dir, args.vault_dir)
            print(f"\n✓ Plugin installed to: {install_dir}")
            print("\nNext steps:")
            print("  1. Reload Obsidian (Ctrl+R or Cmd+R)")
            print("  2. Go to Settings → Community Plugins")
            print("  3. Enable the plugin")
        except Exception as e:
            print(f"✗ Installation failed: {e}")
            return 1
    
    return 0


if __name__ == "__main__":
    exit(main())
