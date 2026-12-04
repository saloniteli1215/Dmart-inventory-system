# DMart Inventory Management System

A responsive inventory dashboard built with HTML, CSS, vanilla JavaScript and a Node.js + Express backend. Data is persisted locally in `data.json`.

## Features
- Dashboard KPIs, sales snapshot and low-stock alerts
- Product create, edit, delete, search and category filtering
- Stock-in / stock-out movement history with insufficient-stock validation
- Quick POS sales that automatically deduct inventory
- Supplier directory
- Category and inventory reports
- JSON data backup export
- Responsive desktop and mobile layout

## Requirements
- Node.js 18 or newer
- Internet connection only for the optional Google Fonts used in the interface

## Run locally
1. Extract the project ZIP.
2. Open the extracted `dmart-inventory` folder in VS Code.
3. Open Terminal in that folder.
4. Run:

   ```bash
   npm install
   npm start
   ```

5. Open **http://localhost:3000** in Chrome or Edge.

## Data storage
The first run creates `data.json` with sample products and suppliers. All changes are saved to this file. Keep a backup before deleting or moving it. Use **Export data** to download a JSON backup.

## Important notes
- This is a local demo / academic project, not an official DMart system.
- No real authentication, payment gateway, barcode hardware integration or multi-user access control is configured.
- For production use, add authentication, role permissions, database backups, input validation, HTTPS and a proper database such as MongoDB or PostgreSQL.
