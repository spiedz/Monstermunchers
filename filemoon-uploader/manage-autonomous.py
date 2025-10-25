#!/usr/bin/env python3
"""
Management script for the Autonomous Series Discovery System
"""

import os
import sys
import json
import subprocess
import argparse
from datetime import datetime

class AutonomousManager:
    def __init__(self):
        self.service_name = "autonomous-discovery"
        self.script_path = "/root/filemoon-uploader/autonomous-series-discovery.py"
        self.config_path = "/root/filemoon-uploader/autonomous-config.json"
        
    def load_config(self):
        """Load configuration from JSON file"""
        try:
            with open(self.config_path, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading config: {e}")
            return None
    
    def save_config(self, config):
        """Save configuration to JSON file"""
        try:
            with open(self.config_path, 'w') as f:
                json.dump(config, f, indent=2)
            return True
        except Exception as e:
            print(f"Error saving config: {e}")
            return False
    
    def start_service(self):
        """Start the autonomous discovery service"""
        try:
            # Copy service file to systemd
            subprocess.run([
                "sudo", "cp", 
                "/root/filemoon-uploader/autonomous-discovery.service",
                "/etc/systemd/system/"
            ], check=True)
            
            # Reload systemd
            subprocess.run(["sudo", "systemctl", "daemon-reload"], check=True)
            
            # Enable and start service
            subprocess.run(["sudo", "systemctl", "enable", self.service_name], check=True)
            subprocess.run(["sudo", "systemctl", "start", self.service_name], check=True)
            
            print("✅ Autonomous discovery service started")
            return True
            
        except Exception as e:
            print(f"❌ Error starting service: {e}")
            return False
    
    def stop_service(self):
        """Stop the autonomous discovery service"""
        try:
            subprocess.run(["sudo", "systemctl", "stop", self.service_name], check=True)
            print("✅ Autonomous discovery service stopped")
            return True
        except Exception as e:
            print(f"❌ Error stopping service: {e}")
            return False
    
    def restart_service(self):
        """Restart the autonomous discovery service"""
        try:
            subprocess.run(["sudo", "systemctl", "restart", self.service_name], check=True)
            print("✅ Autonomous discovery service restarted")
            return True
        except Exception as e:
            print(f"❌ Error restarting service: {e}")
            return False
    
    def get_status(self):
        """Get service status"""
        try:
            result = subprocess.run(
                ["sudo", "systemctl", "status", self.service_name],
                capture_output=True, text=True
            )
            print("Service Status:")
            print(result.stdout)
            return result.returncode == 0
        except Exception as e:
            print(f"❌ Error getting status: {e}")
            return False
    
    def get_logs(self, lines=50):
        """Get service logs"""
        try:
            result = subprocess.run(
                ["sudo", "journalctl", "-u", self.service_name, "-n", str(lines), "--no-pager"],
                capture_output=True, text=True
            )
            print("Service Logs:")
            print(result.stdout)
            return True
        except Exception as e:
            print(f"❌ Error getting logs: {e}")
            return False
    
    def run_once(self):
        """Run discovery once"""
        try:
            print("Running discovery once...")
            result = subprocess.run([
                "python3", self.script_path, "--once"
            ], cwd="/root/filemoon-uploader")
            
            if result.returncode == 0:
                print("✅ Discovery run completed successfully")
            else:
                print("❌ Discovery run failed")
            
            return result.returncode == 0
        except Exception as e:
            print(f"❌ Error running discovery: {e}")
            return False
    
    def update_config(self, key, value):
        """Update configuration value"""
        config = self.load_config()
        if config is None:
            return False
        
        # Navigate to the key path (e.g., "discovery.interval_seconds")
        keys = key.split('.')
        current = config
        
        for k in keys[:-1]:
            if k not in current:
                current[k] = {}
            current = current[k]
        
        current[keys[-1]] = value
        
        if self.save_config(config):
            print(f"✅ Updated {key} to {value}")
            return True
        else:
            print(f"❌ Failed to update {key}")
            return False
    
    def show_config(self):
        """Show current configuration"""
        config = self.load_config()
        if config:
            print("Current Configuration:")
            print(json.dumps(config, indent=2))
        else:
            print("❌ Could not load configuration")
    
    def install_dependencies(self):
        """Install required Python packages"""
        try:
            packages = [
                "requests",
                "sqlite3"  # Usually built-in
            ]
            
            for package in packages:
                if package != "sqlite3":  # Skip built-in packages
                    subprocess.run([
                        "pip3", "install", package
                    ], check=True)
            
            print("✅ Dependencies installed")
            return True
        except Exception as e:
            print(f"❌ Error installing dependencies: {e}")
            return False

def main():
    parser = argparse.ArgumentParser(description="Manage Autonomous Series Discovery System")
    parser.add_argument("command", choices=[
        "start", "stop", "restart", "status", "logs", "run-once", 
        "config", "update-config", "install-deps"
    ])
    parser.add_argument("--key", help="Configuration key for update-config")
    parser.add_argument("--value", help="Configuration value for update-config")
    parser.add_argument("--lines", type=int, default=50, help="Number of log lines to show")
    
    args = parser.parse_args()
    manager = AutonomousManager()
    
    if args.command == "start":
        manager.start_service()
    elif args.command == "stop":
        manager.stop_service()
    elif args.command == "restart":
        manager.restart_service()
    elif args.command == "status":
        manager.get_status()
    elif args.command == "logs":
        manager.get_logs(args.lines)
    elif args.command == "run-once":
        manager.run_once()
    elif args.command == "config":
        manager.show_config()
    elif args.command == "update-config":
        if args.key and args.value is not None:
            manager.update_config(args.key, args.value)
        else:
            print("❌ --key and --value required for update-config")
    elif args.command == "install-deps":
        manager.install_dependencies()

if __name__ == "__main__":
    main()


