# Tab URL Exporter Extension

A Chrome extension that allows you to export all open tab URLs to JSON files or save them to GitHub Gists.

## Features

- 📊 **Tab Statistics**: View total tabs, windows, and unique domains
- 💾 **JSON Export**: Export tab data with customizable options
- 📝 **GitHub Gist Integration**: Save URLs directly to GitHub Gists
- 🔧 **Flexible Options**: Include titles, metadata, timestamps, and grouping
- 🔐 **Secure Authentication**: OAuth-like GitHub token management

## Installation

### From Chrome Web Store (Recommended)
1. Visit the Chrome Web Store
2. Search for "Tab URL Exporter"
3. Click "Add to Chrome"

### Manual Installation (Developer Mode)
1. Download the extension files
2. Open Chrome and go to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked" and select the extension folder

## Usage

### Basic Export
1. Click the extension icon in your browser toolbar
2. View tab statistics (total tabs, windows, domains)
3. Configure export options:
   - ✅ Include page titles
   - ✅ Include metadata (domain, favicon, window ID)
   - ✅ Group by window
   - ✅ Include export timestamp
4. Click "💾 Export JSON" to download

### GitHub Gist Integration
1. Click "📝 Save to Gist" 
2. Follow the authentication process:
   - GitHub token creation page opens
   - Create a token with "gist" scope
   - Paste the token in the extension
3. URLs are saved to a daily Gist (`tabs_YYYY-MM-DD.txt`)
4. Existing Gists for the same date are updated

### Token Management
- Click "🔑 Manage GitHub Token" to:
  - Remove stored token
  - Open GitHub token management
  - Create new token

## Features

### Export Options
- **Include Titles**: Add page titles to the export
- **Include Metadata**: Add domain, favicon, window ID, tab ID, active status
- **Group by Window**: Organize tabs by browser window
- **Include Timestamp**: Add export date/time to the data

### GitHub Gist Features
- **Daily Gists**: One Gist per day with format `tabs_YYYY-MM-DD.txt`
- **URL-Only Content**: Clean list of URLs, one per line
- **Duplicate Removal**: Automatically removes duplicate URLs
- **Update Existing**: Updates today's Gist instead of creating new ones
- **Secure Storage**: Tokens stored securely in browser

## Privacy & Security

- 🔒 **Local Processing**: All tab data is processed locally
- 🔐 **Secure Storage**: GitHub tokens stored securely in Chrome storage
- 🌐 **Minimal Permissions**: Only requests necessary permissions
- 📊 **No Data Collection**: No data is sent to external servers (except GitHub API)

## Permissions

- `tabs`: Access to read tab information
- `downloads`: Save JSON files locally
- `storage`: Store GitHub tokens securely
- `identity`: OAuth authentication (future enhancement)

## Development

### File Structure
```
tab_exporter_ext/
├── manifest.json      # Extension configuration
├── popup.html         # User interface
├── popup.js           # Main functionality
├── icon.png           # Extension icon
└── README.md          # This file
```

### Building
1. Make changes to the source files
2. Create a ZIP file: `zip -r extension.zip . -x "*.git*"`
3. Load in Chrome for testing
4. Submit to Chrome Web Store

## Support

For issues, feature requests, or questions:
- Create an issue on GitHub
- Check the Chrome Web Store reviews
- Contact the developer

## License

This extension is open source and available under the MIT License.

---

**Note**: This extension requires a GitHub Personal Access Token with "gist" scope for the GitHub integration feature.
