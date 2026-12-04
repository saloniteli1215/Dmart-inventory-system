const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, "data.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const seed = {
  products: [
    {id:1,name:"Aashirvaad Atta",sku:"GRC-1001",category:"Grocery",price:265,cost:220,stock:42,minStock:15,expiry:"2027-05-20",supplier:"ITC Foods"},
    {id:2,name:"Amul Taaza Milk",sku:"DRY-2001",category:"Dairy",price:28,cost:23,stock:8,minStock:20,expiry:"2026-11-25",supplier:"Amul"},
    {id:3,name:"Tata Salt",sku:"GRC-1002",category:"Grocery",price:28,cost:20,stock:120,minStock:25,expiry:"2028-01-10",supplier:"Tata Consumer"},
    {id:4,name:"Maggi Noodles",sku:"SNA-3001",category:"Snacks",price:14,cost:10,stock:65,minStock:20,expiry:"2027-03-15",supplier:"Nestle"},
    {id:5,name:"Coca-Cola 750ml",sku:"BEV-4001",category:"Beverages",price:40,cost:30,stock:12,minStock:18,expiry:"2027-02-01",supplier:"HCCB"},
    {id:6,name:"Dove Soap",sku:"PER-5001",category:"Personal Care",price:55,cost:42,stock:75,minStock:20,expiry:"2028-06-01",supplier:"HUL"}
  ],
  sales: [
    {id:1001,productId:1,productName:"Aashirvaad Atta",qty:2,total:530,date:new Date().toISOString()},
    {id:1002,productId:4,productName:"Maggi Noodles",qty:10,total:140,date:new Date(Date.now()-86400000).toISOString()}
  ],
  movements: [],
  suppliers: [
    {id:1,name:"ITC Foods",contact:"1800-425-4444",email:"orders@itc.example",category:"Grocery"},
    {id:2,name:"Amul",contact:"1800-258-3333",email:"supply@amul.example",category:"Dairy"},
    {id:3,name:"Hindustan Unilever",contact:"1800-102-2221",email:"sales@hul.example",category:"Personal Care"}
  ]
};
function readDB(){ try { return JSON.parse(fs.readFileSync(DB_FILE,"utf8")); } catch { fs.writeFileSync(DB_FILE,JSON.stringify(seed,null,2)); return structuredClone(seed); } }
function writeDB(db){ fs.writeFileSync(DB_FILE,JSON.stringify(db,null,2)); }
let db = readDB();
const nextId = arr => arr.reduce((m,x)=>Math.max(m,Number(x.id)||0),0)+1;

app.get("/api/summary",(req,res)=>{
 const today = new Date().toDateString();
 const todaySales = db.sales.filter(s=>new Date(s.date).toDateString()===today);
 const revenue = todaySales.reduce((s,x)=>s+x.total,0);
 const stockValue = db.products.reduce((s,p)=>s+p.cost*p.stock,0);
 res.json({
  products:db.products.length,stockUnits:db.products.reduce((s,p)=>s+p.stock,0),
  stockValue,lowStock:db.products.filter(p=>p.stock<=p.minStock).length,
  todayRevenue:revenue,todayOrders:todaySales.length,
  estimatedProfit:db.sales.reduce((s,x)=>s+x.total,0)-db.sales.reduce((s,x)=>{const p=db.products.find(p=>p.id===x.productId);return s+(p?p.cost*x.qty:0)},0)
 });
});
app.get("/api/products",(req,res)=>{
 const q=(req.query.q||"").toLowerCase();
 res.json(db.products.filter(p=>[p.name,p.sku,p.category,p.supplier].join(" ").toLowerCase().includes(q)));
});
app.post("/api/products",(req,res)=>{
 const {name,sku,category,price,cost,stock,minStock,expiry,supplier}=req.body;
 if(!name||!sku||!category||Number(price)<0||Number(stock)<0) return res.status(400).json({error:"Please enter valid product details."});
 if(db.products.some(p=>p.sku.toLowerCase()===String(sku).toLowerCase())) return res.status(409).json({error:"SKU already exists."});
 const p={id:nextId(db.products),name,sku,category,price:Number(price),cost:Number(cost)||0,stock:Number(stock),minStock:Number(minStock)||0,expiry:expiry||"",supplier:supplier||"—"};
 db.products.unshift(p); writeDB(db); res.status(201).json(p);
});
app.put("/api/products/:id",(req,res)=>{
 const p=db.products.find(x=>x.id===Number(req.params.id)); if(!p)return res.status(404).json({error:"Product not found."});
 Object.assign(p,req.body,{price:Number(req.body.price),cost:Number(req.body.cost),stock:Number(req.body.stock),minStock:Number(req.body.minStock)}); writeDB(db); res.json(p);
});
app.delete("/api/products/:id",(req,res)=>{
 db.products=db.products.filter(p=>p.id!==Number(req.params.id)); writeDB(db); res.json({ok:true});
});
app.post("/api/stock",(req,res)=>{
 const p=db.products.find(x=>x.id===Number(req.body.productId)); const qty=Number(req.body.qty);
 if(!p||!Number.isInteger(qty)||qty<1||!["in","out"].includes(req.body.type))return res.status(400).json({error:"Invalid stock movement."});
 if(req.body.type==="out"&&p.stock<qty)return res.status(400).json({error:"Not enough stock available."});
 p.stock += req.body.type==="in"?qty:-qty;
 db.movements.unshift({id:nextId(db.movements),productId:p.id,productName:p.name,type:req.body.type,qty,date:new Date().toISOString(),note:req.body.note||""});
 writeDB(db); res.json(p);
});
app.post("/api/sales",(req,res)=>{
 const p=db.products.find(x=>x.id===Number(req.body.productId)); const qty=Number(req.body.qty);
 if(!p||!Number.isInteger(qty)||qty<1)return res.status(400).json({error:"Choose a product and valid quantity."});
 if(p.stock<qty)return res.status(400).json({error:"Insufficient stock."});
 p.stock-=qty; const sale={id:nextId(db.sales),productId:p.id,productName:p.name,qty,total:p.price*qty,date:new Date().toISOString()};
 db.sales.unshift(sale); db.movements.unshift({id:nextId(db.movements),productId:p.id,productName:p.name,type:"out",qty,date:sale.date,note:"POS sale"});
 writeDB(db); res.status(201).json(sale);
});
app.get("/api/sales",(req,res)=>res.json(db.sales));
app.get("/api/movements",(req,res)=>res.json(db.movements));
app.get("/api/suppliers",(req,res)=>res.json(db.suppliers));
app.post("/api/suppliers",(req,res)=>{
 const {name,contact,email,category}=req.body; if(!name)return res.status(400).json({error:"Supplier name is required."});
 const s={id:nextId(db.suppliers),name,contact:contact||"",email:email||"",category:category||"General"};db.suppliers.unshift(s);writeDB(db);res.status(201).json(s);
});
app.delete("/api/suppliers/:id",(req,res)=>{db.suppliers=db.suppliers.filter(s=>s.id!==Number(req.params.id));writeDB(db);res.json({ok:true});});
app.get("/api/export",(req,res)=>{res.setHeader("Content-Disposition",'attachment; filename="dmart-inventory-backup.json"');res.json(db);});
app.get("*",(req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log(`DMart Inventory running at http://localhost:${PORT}`));
