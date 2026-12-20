# Student Notes LMS

A local web app for students to view and download shared notes. An administrator can upload and delete notes.

## Requirements

- Windows
- Node.js installed
- Google Chrome or another modern browser

## Start the website

1. Keep `README.md`, `server.js`, `Project New.html`, and `Start_LMS_FINAL_v2.bat` in the same folder.
2. Double-click `Start_LMS_FINAL_v2.bat`.
3. Keep the black server window open while using the website.
4. Open `http://localhost:4000/` in your browser if it does not open automatically.

The server creates `admin-config.json`, `users.json`, and `notes.json` for local use when they are missing. The first-start admin login is printed in the server window. Keep it private.

## GitHub upload

Upload the source files and this README. Do not upload `admin-config.json`, `users.json`, `notes.json`, or `node_modules`. Those files contain local login or uploaded-note data, or installed packages.

The `.gitignore` file should be in this same folder and contain:

```gitignore
node_modules/
admin-config.json
users.json
notes.json
.env
```

## Project files

- `Project New.html` - website interface
- `server.js` - Node.js server and API
- `Start_LMS_FINAL_v2.bat` - Windows launcher
- `.gitignore` - keeps local data and installed packages out of Git uploads
