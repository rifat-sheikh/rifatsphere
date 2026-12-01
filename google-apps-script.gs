// RifatSphere Agro — Google Apps Script order receiver
// Create a Google Sheet, open Extensions > Apps Script, paste this file, save, then deploy as a Web App.
// Execute as: Me | Who has access: Anyone
const DELIVERY_FEE = 100;
const HEADERS = ["Order ID","Order Date","Customer Name","Phone","District / City","Full Address","Order Notes","Payment Method","Items","Item Count","Subtotal (BDT)","Delivery Fee (BDT)","Total (BDT)","Order Status"];
const CATALOG = {
  1:["Black Rice (কালো চাল) ১ কেজি",530,"1.0kg"],
  2:["মিক্স মসলা ২৫০ গ্রাম",540,"250g"],
  3:["দেশি ধনিয়ার গুঁড়া ৫০০ গ্রাম",270,"500g"],
  4:["হলুদের গুঁড়ো ৫০০ গ্রাম",295,"500g"],
  5:["মরিচের গুঁড়ো ৫০০ গ্রাম",375,"500g"],
  6:["কালোজিরা ফুলের মধু ১ কেজি",1450,"1.0kg"],
  7:["দেশি গমের লাল আটা ১ কেজি",100,"1.0kg"],
  8:["দেশি ঘি ৫০০ গ্রাম",850,"500g"],
  9:["কালোজিরা ফুলের মধু ৫০০ গ্রাম",725,"500g"],
  10:["লিচু ফুলের মধু ১ কেজি",800,"1.0kg"],
  11:["লিচু ফুলের মধু ৫০০ গ্রাম",400,"500g"],
  12:["দেশি সরিষার তেল ৫ লিটার",1600,"5.0L"],
  13:["দেশি সরিষার তেল ২ লিটার",640,"2.0L"],
  14:["দেশি সরিষার তেল ১ লিটার",320,"1.0L"],
  15:["দেশি ঘি ১ কেজি",1700,"1.0kg"],
  16:["খাঁটি খেজুরের ঝোলা গুড় (লিকুইড) ৫০০ গ্রাম (Pre Order)",425,"500g"],
  17:["খাঁটি খেজুরের ঝোলা গুড় (লিকুইড) ১ কেজি (Pre order)",850,"1.0kg"],
  18:["খাঁটি খেজুরের পাটালি গুড় ৫০০ গ্রাম (Pre Order)",425,"500g"],
  19:["খাঁটি খেজুরের পাটালি গুড় ১ কেজি (Pre Order)",850,"1.0kg"],
  20:["দেশি মসুরের ডাল ১ কেজি",190,"1.0kg"],
  21:["লক্ষ্মী দিঘা ধানের লাল চাল ১ কেজি",110,"1.0kg"],
  22:["ব্ল্যাক রাইস (কালো ধান) বীজ ১ কেজি",800,"1.0kg"],
  23:["মিক্স মসলা ৫০০ গ্রাম",1080,"500g"],
  24:["দেশি কালোজিরা ১ কেজি",700,"1.0kg"],
  25:["দেশি কালোজিরা ৫০০ গ্রাম",350,"500g"],
  26:["দেশি কালোজিরা ২৫০ গ্রাম",175,"250g"],
  27:["দেশি ধনিয়ার গুঁড়া ১ কেজি",540,"1.0kg"]
};

function doGet() {
  return ContentService.createTextOutput("RifatSphere Agro order endpoint is running.");
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const customer = data.customer || {};
    const name = clean(customer.name, 100);
    const phone = clean(customer.phone, 20);
    const district = clean(customer.district, 80);
    const address = clean(customer.address, 300);
    const notes = clean(customer.notes, 500);
    if (!name || !/^(?:\+?88)?01[3-9]\d{8}$/.test(phone.replace(/[\\s-]/g,"")) || !district || !address) {
      throw new Error("Please provide valid customer details and a Bangladesh mobile number.");
    }
    if (!Array.isArray(data.items) || data.items.length < 1 || data.items.length > 30) throw new Error("Invalid order items.");
    let subtotal = 0, count = 0;
    const lines = data.items.map(item => {
      const id = Number(item.id), qty = Number(item.quantity), product = CATALOG[id];
      if (!product || !Number.isInteger(qty) || qty < 1 || qty > 50) throw new Error("Invalid product or quantity.");
      count += qty; subtotal += product[1] * qty;
      return product[0] + " × " + qty + " = ৳" + (product[1] * qty);
    });
    if (count > 100) throw new Error("Order quantity is too large.");
    const orderId = clean(data.orderId, 40) || ("RSA-" + Utilities.getUuid().slice(0,8).toUpperCase());
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Orders") || SpreadsheetApp.getActiveSpreadsheet().insertSheet("Orders");
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(HEADERS);
      sheet.setFrozenRows(1);
    }
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      sheet.appendRow([orderId,new Date(),name,phone,district,address,notes,"Cash on Delivery",lines.join("\n"),count,subtotal,DELIVERY_FEE,subtotal+DELIVERY_FEE,"New"]);
    } finally {
      lock.releaseLock();
    }
    return output({ok:true,orderId:orderId});
  } catch (err) {
    return output({ok:false,error:String(err.message || err)});
  }
}

function clean(value, max) {
  return String(value == null ? "" : value).replace(/[<>]/g,"").trim().slice(0,max);
}
function output(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}