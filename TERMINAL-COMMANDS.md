# 💻 Essential Terminal Commands Guide

## 📁 File and Directory Operations

### Navigation
```bash
# Get current directory
pwd                          # Unix/Mac
Get-Location                 # PowerShell

# List files and directories
ls                          # Unix/Mac
ls -la                      # Unix/Mac (detailed view)
dir                         # Windows CMD
Get-ChildItem               # PowerShell
ls                          # PowerShell (alias)

# Change directory
cd <directory-name>         # Navigate to directory
cd ..                       # Go up one level
cd ~                        # Go to home directory (Unix/Mac)
cd $HOME                    # Go to home directory (PowerShell)
cd /                        # Go to root directory (Unix/Mac)
cd C:\                      # Go to C: drive (Windows)
```

### File Operations
```bash
# Create files
touch filename.txt          # Unix/Mac
New-Item filename.txt       # PowerShell
echo. > filename.txt        # Windows CMD

# Create directories
mkdir directory-name        # All platforms
New-Item -ItemType Directory dirname  # PowerShell

# Copy files/directories
cp file1.txt file2.txt      # Unix/Mac
copy file1.txt file2.txt    # Windows CMD
Copy-Item file1.txt file2.txt  # PowerShell

# Move/rename files
mv oldname.txt newname.txt  # Unix/Mac
move oldname.txt newname.txt # Windows CMD
Move-Item oldname.txt newname.txt  # PowerShell

# Delete files
rm filename.txt             # Unix/Mac
del filename.txt            # Windows CMD
Remove-Item filename.txt    # PowerShell

# Delete directories
rm -rf directory-name       # Unix/Mac (recursive)
rmdir /s directory-name     # Windows CMD
Remove-Item -Recurse directory-name  # PowerShell
```

## 🔍 Search and Find

```bash
# Find files by name
find . -name "*.js"         # Unix/Mac
Get-ChildItem -Recurse -Filter "*.js"  # PowerShell

# Search inside files
grep "search-term" file.txt # Unix/Mac
Select-String "search-term" file.txt  # PowerShell

# Search recursively in all files
grep -r "search-term" .     # Unix/Mac
Get-ChildItem -Recurse | Select-String "search-term"  # PowerShell
```

## 📦 Package Management (Node.js)

### npm Commands
```bash
# Initialize project
npm init                    # Interactive setup
npm init -y                 # Quick setup with defaults

# Install packages
npm install package-name    # Install locally
npm install -g package-name # Install globally
npm install --save-dev package-name  # Install as dev dependency

# Install from package.json
npm install                 # Install all dependencies
npm ci                      # Clean install (faster, for CI)

# Update packages
npm update                  # Update all packages
npm update package-name     # Update specific package
npm outdated               # Check for outdated packages

# Remove packages
npm uninstall package-name  # Remove package
npm uninstall -g package-name  # Remove global package

# Run scripts
npm start                   # Run start script
npm test                    # Run test script
npm run script-name         # Run custom script

# Other useful commands
npm list                    # List installed packages
npm list -g                 # List global packages
npm audit                   # Check for vulnerabilities
npm audit fix               # Fix vulnerabilities
```

### Yarn Commands
```bash
# Initialize project
yarn init                   # Interactive setup
yarn init -y                # Quick setup

# Install packages
yarn add package-name       # Install locally
yarn global add package-name # Install globally
yarn add --dev package-name # Install as dev dependency

# Install from package.json
yarn install                # Install all dependencies

# Update packages
yarn upgrade                # Update all packages
yarn upgrade package-name   # Update specific package

# Remove packages
yarn remove package-name    # Remove package
yarn global remove package-name  # Remove global package

# Run scripts
yarn start                  # Run start script
yarn test                   # Run test script
yarn script-name           # Run custom script

# Other useful commands
yarn list                   # List installed packages
yarn outdated              # Check for outdated packages
```

## 🔧 Git Commands

### Basic Git Operations
```bash
# Initialize repository
git init                    # Initialize new Git repo

# Clone repository
git clone <repository-url>  # Clone remote repository

# Check status
git status                  # Check working directory status
git log                     # View commit history
git log --oneline          # Compact commit history

# Add files to staging
git add filename.txt        # Add specific file
git add .                   # Add all files in current directory
git add -A                  # Add all files in repository

# Commit changes
git commit -m "Commit message"  # Commit with message
git commit -am "Message"    # Add and commit in one step

# View differences
git diff                    # Show unstaged changes
git diff --staged          # Show staged changes
git diff HEAD~1            # Compare with previous commit
```

### Branch Operations
```bash
# Branch management
git branch                  # List local branches
git branch -a              # List all branches (local + remote)
git branch new-branch      # Create new branch
git checkout branch-name   # Switch to branch
git checkout -b new-branch # Create and switch to new branch
git merge branch-name      # Merge branch into current branch
git branch -d branch-name  # Delete branch

# Modern Git commands
git switch branch-name     # Switch to branch (newer syntax)
git switch -c new-branch   # Create and switch to new branch
```

### Remote Operations
```bash
# Remote repository management
git remote                 # List remote repositories
git remote -v              # List remotes with URLs
git remote add origin <url> # Add remote repository

# Push and pull
git push origin main       # Push to remote repository
git push -u origin main    # Push and set upstream
git pull origin main       # Pull from remote repository
git fetch                  # Fetch changes without merging

# Check remote status
git remote show origin     # Show remote repository info
```

## 🖥️ System Information

```bash
# System information
whoami                     # Current username
date                       # Current date and time
uptime                     # System uptime (Unix/Mac)
Get-ComputerInfo          # System info (PowerShell)

# Process management
ps                         # List running processes (Unix/Mac)
Get-Process               # List processes (PowerShell)
kill <process-id>         # Kill process (Unix/Mac)
Stop-Process -Id <id>     # Kill process (PowerShell)

# Network
ping google.com           # Test network connectivity
curl <url>                # Make HTTP request (Unix/Mac)
Invoke-WebRequest <url>   # Make HTTP request (PowerShell)
```

## 🔍 File Content Operations

```bash
# View file contents
cat filename.txt          # Show entire file (Unix/Mac)
Get-Content filename.txt  # Show file content (PowerShell)
head filename.txt         # Show first 10 lines (Unix/Mac)
tail filename.txt         # Show last 10 lines (Unix/Mac)
less filename.txt         # View file page by page (Unix/Mac)

# Count lines, words, characters
wc filename.txt           # Word count (Unix/Mac)
wc -l filename.txt        # Line count only
```

## 🔧 Development Server Commands

```bash
# Node.js development
node app.js               # Run Node.js application
node --watch app.js       # Run with automatic restart (Node 18+)
nodemon app.js            # Run with nodemon (if installed)

# Python development
python app.py             # Run Python application
python -m venv venv       # Create virtual environment
source venv/bin/activate  # Activate venv (Unix/Mac)
venv\Scripts\activate     # Activate venv (Windows)

# Check versions
node --version            # Node.js version
npm --version             # npm version
git --version             # Git version
python --version          # Python version
```

## 🌐 Database Commands

### MongoDB
```bash
# MongoDB commands (if installed locally)
mongod                    # Start MongoDB server
mongo                     # Connect to MongoDB shell
mongosh                   # New MongoDB shell

# In MongoDB shell
show dbs                  # List databases
use mydb                  # Switch to database
show collections          # List collections
db.users.find()          # Find all documents in users collection
```

### PostgreSQL
```bash
# PostgreSQL commands
psql -U username -d database  # Connect to PostgreSQL
createdb mydb             # Create database
dropdb mydb               # Drop database

# In psql shell
\l                        # List databases
\c database_name          # Connect to database
\dt                       # List tables
\q                        # Quit
```

### MySQL
```bash
# MySQL commands
mysql -u username -p      # Connect to MySQL
mysqladmin create mydb    # Create database

# In MySQL shell
SHOW DATABASES;           # List databases
USE database_name;        # Switch to database
SHOW TABLES;              # List tables
EXIT;                     # Quit
```

## 🚀 Quick Tips

1. **Use Tab completion**: Start typing and press Tab to auto-complete
2. **Command history**: Use ↑ and ↓ arrows to navigate command history
3. **Clear terminal**: `clear` (Unix/Mac) or `cls` (Windows)
4. **Stop running process**: Ctrl+C
5. **Background process**: Add `&` at the end (Unix/Mac)
6. **Multiple commands**: Use `;` to chain commands
7. **Command help**: Add `--help` or `-h` to most commands
