// --- Firebase Setup ---

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import { getFirestore, collection, addDoc, getDocs, doc, setDoc, getDoc, query, where, updateDoc, increment, deleteDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {

    apiKey: "AIzaSyBcOWAKbiYBlaT6rrDM1IYNH2PhsxZkJ28", 

    authDomain: "meno-a3f39.firebaseapp.com",

    projectId: "meno-a3f39",

};

const app = initializeApp(firebaseConfig);

const db = getFirestore(app);

// --- المتغيرات والبيانات ---

const ADMIN_KEY = "987456123MENO@"; 

let storeData = [];

let buyItem = null;

let activePromo = null;

let selectedPaymentMethodKey = null; 

let paymentConfig = {};

// ******** التعديل المطلوب: تم تخفيض العمولة إلى 5% (0.05) ********

const PROMO_COMMISSION_PERCENT = 0.05; 

// Default Payment Structure (Updated for better config)

const defaultPaymentConfig = {

    vodafoneCashNumbers: ["01113318419", "01098765432"], // إضافة رقم افتراضي آخر

    carriers: {

        voda: { number: null, active: true, name: "Vodafone Cash", fields: "رقم هاتف العميل" },

        orange: { number: "01234567890", active: false, name: "Orange Cash", fields: "رقم هاتف العميل" },

        etisalat: { number: "01123456789", active: false, name: "Etisalat Cash", fields: "رقم هاتف العميل" },

        we: { number: "01523456789", active: false, name: "We Pay", fields: "رقم هاتف العميل" }

    }

};

// Default Store Structure (Added a boolean flag for promo restriction)

const fullDefaultStore = [

    { name: "شحن العاب 🎮", id: "cat_games", parentId: "ROOT", isPromoRestricted: true, subs: [

        { name: "PUBG Mobile", id: "sub_pubg", parentId: "cat_games", items: [

            { name: "60 UC", price: 55, id: "9", stock: 999, image: "https://via.placeholder.com/150/FF4500/FFFFFF?text=60UC", orderField: "ID اللعبة" },

            { name: "325 UC", price: 225, id: "10", stock: 999, image: "https://via.placeholder.com/150/FF4500/FFFFFF?text=325UC", orderField: "ID اللعبة" }

        ]},

        { name: "Free Fire", id: "sub_ff", parentId: "cat_games", items: [

            { name: "100 جوهرة", price: 30, id: "11", stock: 999, image: "https://via.placeholder.com/150/00FFFF/000000?text=100FF", orderField: "ID اللعبة" }

        ]}

    ]},

    { name: "خدمات سوشيال ✨", id: "cat_social", parentId: "ROOT", isPromoRestricted: false, subs: [

        { name: "TikTok", id: "sub_tik", parentId: "cat_social", items: [

            { name: "1000 مشاهده", price: 5, id: "18", stock: 999, image: "https://via.placeholder.com/150/000000/FFFFFF?text=1K+VIEW", orderField: "رابط الفيديو" }

        ]}

    ]},

    { name: "اشتراكات 🍿", id: "cat_subs", parentId: "ROOT", isPromoRestricted: false, subs: [

        { name: "Netflix", id: "sub_netflix", parentId: "cat_subs", items: [

            { name: "شهر بريميوم", price: 150, id: "12", stock: 50, image: "https://via.placeholder.com/150/E50914/FFFFFF?text=Netflix", orderField: "البريد الإلكتروني" }

        ]}

    ]}

];

// --- 3. التشغيل الأولي ---

window.onload = async function() {

    await initStore();

    await loadPaymentConfig();

    window.renderMainCategories();

};

async function initStore() {

    try {

        const docSnap = await getDocs(collection(db, "settings"));

        let found = false;

        docSnap.forEach(d => {

            if(d.id === "storeData_v3") { 

                storeData = JSON.parse(d.data().json);

                found = true;

            }

        });

        if(!found) {

            storeData = fullDefaultStore;

            await setDoc(doc(db, "settings", "storeData_v3"), { json: JSON.stringify(storeData) });

        }

    } catch(e) {

        console.error("Error loading DB, using defaults:", e);

        storeData = fullDefaultStore; 

    }

}

// ************ PAYMENT CONFIGURATION LOGIC ************

async function loadPaymentConfig() {

    const docRef = doc(db, "settings", "payment_config");

    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {

        paymentConfig = docSnap.data();

    } else {

        paymentConfig = defaultPaymentConfig;

        await setDoc(docRef, paymentConfig);

    }

    window.renderCashSelectionOptions();

}

function getRandomVodafoneCashNumber() {

    const numbers = paymentConfig.vodafoneCashNumbers || [];

    if (numbers.length === 0) {

        return "⚠️ لا يوجد أرقام فودافون كاش متاحة حالياً.";

    }

    const randomIndex = Math.floor(Math.random() * numbers.length);

    return numbers[randomIndex];

}

// --- Renders buttons based on active carriers ---

window.renderCashSelectionOptions = function() {

    const selectionDiv = document.getElementById("cashSelectionButtons");

    selectionDiv.innerHTML = "";

    

    let optionsAvailable = false;

    const carriers = paymentConfig.carriers || {};

    // Check Vodafone Cash

    const voda = carriers.voda;

    if (voda && voda.active && paymentConfig.vodafoneCashNumbers.length > 0) {

        const btn = document.createElement("button");

        btn.textContent = `🔴 ${voda.name}`;

        btn.style.backgroundColor = '#d32f2f';

        btn.style.color = 'white';

        btn.onclick = () => window.selectCashMethod('voda', null, voda.name, voda.fields);

        selectionDiv.appendChild(btn);

        optionsAvailable = true;

    }

    // Check other carriers

    for (const key in carriers) {

        const carrier = carriers[key];

        if (key !== 'voda' && carrier.active && carrier.number) { 

            const btn = document.createElement("button");

            btn.textContent = `⚫ ${carrier.name}`;

            let color = '#555';

            if(key === 'etisalat') color = '#00FFFF';

            if(key === 'orange') color = '#FF4500';

            if(key === 'we') color = '#9932CC';

            btn.style.backgroundColor = color;

            btn.style.color = 'white';

            btn.onclick = () => window.selectCashMethod(key, carrier.number, carrier.name, carrier.fields);

            selectionDiv.appendChild(btn);

            optionsAvailable = true;

        }

    }

    

    if (!optionsAvailable) {

        selectionDiv.innerHTML = "<p style='color:red;'>⚠️ لا توجد وسائل دفع نقدي مفعلة حالياً. يرجى مراجعة الإدارة.</p>";

    }

}

// --- Handles the selection of the cash transfer method ---

window.selectCashMethod = function(methodKey, fixedNumber, carrierName, requiredFieldLabel) {

    selectedPaymentMethodKey = methodKey;

    const detailsDiv = document.getElementById("cashTransferDetails");

    const transferDisplay = document.getElementById("transferNumberDisplay");

    

    let transferNumber = "";

    if (methodKey === 'voda') {

        transferNumber = getRandomVodafoneCashNumber();

    } else {

        transferNumber = fixedNumber;

    }

    

    document.getElementById("selectedCarrierName").textContent = carrierName;

    transferDisplay.textContent = transferNumber;

    document.getElementById("payFieldLabel").textContent = requiredFieldLabel + ":";

    document.getElementById("cashMethodSelection").classList.add('hidden');

    detailsDiv.classList.remove('hidden');

}

// --- وظيفة مساعدة: البحث عن عنصر في الهيكل بالـ ID أو الاسم ---

function findItemById(idOrName) {

    let result = null;

    const trimmedInput = idOrName.trim();

    

    function search(list, parent = null) {

        for(let el of list) {

            

            if(el.id === trimmedInput || el.name === trimmedInput) {

                result = { ...el, parent: parent };

                return true; 

            }

            

            if(el.subs && search(el.subs, el)) return true;

            if(el.items) {

                const item = el.items.find(x => x.id === trimmedInput || x.name === trimmedInput);

                if(item) {

                    result = { ...item, parent: el };

                    return true;

                }

            }

        }

        return false;

    }

    search(storeData);

    return result;

}

// --- وظيفة مساعدة: البحث عن ID العنصر بالاسم أو الـ ID (للحذف) --- 

function findIdByNameOrId(input) {

    let foundId = null;

    const trimmedInput = input.trim();

    

    function search(list) {

        for(const el of list) {

            if (el.name && el.name.trim() === trimmedInput) {

                foundId = el.id;

                return true;

            }

            if (el.id === trimmedInput) {

                foundId = el.id;

                return true;

            }

            if (el.subs && search(el.subs)) return true;

            if (el.items) {

                const item = el.items.find(x => x.name.trim() === trimmedInput || x.id === trimmedInput);

                if (item) {

                    foundId = item.id;

                    return true;

                }

            }

        }

        return false;

    }

    search(storeData);

    return foundId;

}

// --- 4. منطق عرض المتجر --- 

window.renderMainCategories = function() { // Ensure global scope

    const container = document.getElementById("mainCategories");

    container.innerHTML = "";

    document.getElementById("subCategories").style.display = "none";

    document.getElementById("itemsGrid").style.display = "none";

    storeData.forEach(cat => {

        const btn = document.createElement("button");

        btn.textContent = cat.name;

        btn.onclick = () => window.showSubOrItems(cat.id); // Use window.showSubOrItems

        container.appendChild(btn);

    });

    container.style.display = "flex"; // Changed from block to flex

}

window.showSubOrItems = function(id) { // Ensure global scope

    const cat = findItemById(id);

    if (!cat) return; 

    const subDiv = document.getElementById("subCategories");

    const itemDiv = document.getElementById("itemsGrid");

    

    subDiv.innerHTML = "";

    itemDiv.innerHTML = "";

    itemDiv.style.display = "none";

    const backBtn = document.createElement("button");

    backBtn.textContent = "🔙 رجوع للأقسام الرئيسية";

    backBtn.style.background = "#666";

    backBtn.style.width = "95%";

    backBtn.style.maxWidth = "400px";

    backBtn.onclick = window.renderMainCategories; // Use window.renderMainCategories

    subDiv.appendChild(backBtn);

    

    subDiv.innerHTML += `<h3 style="width:100%; text-align:center;">أقسام ${cat.name}</h3>`;

    if(cat.subs && cat.subs.length > 0) {

        cat.subs.forEach(sub => {

            const btn = document.createElement("button");

            btn.textContent = sub.name;

            btn.onclick = () => window.showItems(sub.id); // Use window.showItems

            subDiv.appendChild(btn);

        });

        subDiv.style.display = "flex";

    } else {

        subDiv.style.display = "none";

        window.showItems(cat.id); // Use window.showItems

    }

    document.getElementById("mainCategories").style.display = "none";

}

window.showItems = function(id) { // Ensure global scope

    const obj = findItemById(id);

    if (!obj) return;

    

    const itemDiv = document.getElementById("itemsGrid");

    const subDiv = document.getElementById("subCategories");

    

    subDiv.style.display = "none";

    itemDiv.innerHTML = "";

    

    const backBtn = document.createElement("button");

    backBtn.style.background = "#666";

    backBtn.style.width = "95%";

    backBtn.style.maxWidth = "400px";

    

    // --- Logic for Back Button (FIXED) ---

    let backText = "🔙 رجوع للأقسام الرئيسية";

    if (obj.parentId === "ROOT" || !obj.parentId) {

        backBtn.onclick = window.renderMainCategories;

    } else {

        const parent = findItemById(obj.parentId);

        if (parent && parent.parentId === "ROOT") {

            backText = `⬅️ رجوع لقائمة ${parent.name}`;

            backBtn.onclick = window.renderMainCategories;

        } else if (parent && parent.parentId) {

            const grandParent = findItemById(parent.parentId);

             backText = `⬅️ رجوع لقائمة ${grandParent.name}`;

            backBtn.onclick = () => window.showSubOrItems(parent.parentId);

        } else {

            backBtn.onclick = window.renderMainCategories;

        }

    }

    backBtn.textContent = backText;

    

    const backContainer = document.createElement("div");

    backContainer.style.width = "100%";

    backContainer.style.textAlign = "center";

    backContainer.appendChild(backBtn);

    itemDiv.appendChild(backContainer);

    itemDiv.innerHTML += `<h3 style="width:100%; text-align:center;">منتجات ${obj.name}</h3>`;

    

    const itemsList = obj.items || [];

    if(itemsList.length > 0) {

        itemsList.forEach(item => {

            const card = document.createElement("div");

            card.className = "card";

            if(item.discountNote) {

                card.innerHTML += `<div class="discount-tag">${item.discountNote}</div>`;

            }

            const stockStatus = (item.stock > 0 || item.stock === undefined) ? 

                `<span style="color:lime;">✅ متوفر</span>` : 

                `<span style="color:red;">⛔ نفد</span>`;

            

            card.innerHTML += `

                <img src="${item.image || 'https://via.placeholder.com/150/0f0c29/FFFFFF?text=Product'}" onerror="this.src='https://via.placeholder.com/150/0f0c29/FFFFFF?text=Product'">

                <h4>${item.name}</h4>

                <p class="id-status">

                    <span>ID: ${item.id}</span>

                    <span>${stockStatus}</span>

                </p>

                <span class="price">${item.price.toFixed(2)} ج</span>

                <button onclick="goToPayment('${item.id}')" ${item.stock === 0 ? 'disabled' : ''}>شراء الآن 🚀</button>

            `;

            itemDiv.appendChild(card);

        });

    } else {

        itemDiv.innerHTML += "<p style='width:100%;'>لا توجد سلع هنا.</p>";

    }

    itemDiv.style.display = "flex";

}

// --- 5. البحث ودخول المشرف ---

window.handleSearch = function() { // Ensure global scope

    const val = document.getElementById("searchInput").value.trim();

    const resDiv = document.getElementById("searchResultArea");

    resDiv.innerHTML = "";

    document.getElementById("adminLoginModal").style.display = 'none';

    if (val === ADMIN_KEY) {

        document.getElementById('searchInput').value = '';

        document.getElementById('adminPass').value = ADMIN_KEY;

        document.getElementById('adminLoginModal').style.display = 'flex';

        return; 

    }

    if(!val) return;

    let found = findItemById(val);

    if(found && found.price !== undefined) {

        resDiv.innerHTML = `

            <div class="card" style="width:90%; max-width:300px; margin:15px auto; background:rgba(0,255,255,0.1); text-align:center; padding: 20px;">

                <h3 style="color:#00FFFF; margin-bottom: 10px;">${found.name}</h3>

                <p style="color:lime; font-size: 24px;">${found.price.toFixed(2)} ج</p>

                <button onclick="goToPayment('${found.id}')" style="margin-top: 15px;">شراء الآن</button>

            </div>

        `;

    } else {

        resDiv.innerHTML = "<p style='color:red;'>لم يتم العثور على منتج بهذا الاسم أو الـ ID.</p>";

    }

}

// --- 6. الدفع والتأكيد ---

window.goToPayment = function(id) { // Ensure global scope

    let item = findItemById(id); 

    

    if(!item || item.price === undefined) return;

    buyItem = item;

    activePromo = null;

    selectedPaymentMethodKey = null;

    document.getElementById("storeView").classList.remove("active");

    document.getElementById("paymentView").classList.add("active");

    document.getElementById("payName").textContent = item.name;

    document.getElementById("payPrice").textContent = item.price.toFixed(2);

    document.getElementById("payQty").value = 1;

    document.getElementById("payFieldLabel").textContent = item.orderField || "المطلوب:";

    document.getElementById("payFieldData").placeholder = item.orderField || "أدخل البيانات";

    document.getElementById("promoStatus").textContent = "";

    document.getElementById("clientPromoInput").value = "";

    document.getElementById("payWallet").value = "";

    document.getElementById("payQty").max = item.stock || 999;

    

    // Check if the item's parent category restricts promo codes

    const parentCat = findItemById(item.parentId);

    const isRestricted = parentCat && parentCat.isPromoRestricted;

    

    const promoArea = document.getElementById("promoArea");

    if(isRestricted) {

        promoArea.style.display = 'none';

        document.getElementById("promoStatus").textContent = '⚠️ لا يمكن استخدام كود خصم على هذا المنتج.';

    } else {

        promoArea.style.display = 'block';

        document.getElementById("promoStatus").textContent = '';

    }

    document.getElementById("cashMethodSelection").classList.remove('hidden');

    document.getElementById("cashTransferDetails").classList.add('hidden');

    window.renderCashSelectionOptions();

    window.updateCalc();

}

window.updateCalc = function() { // Ensure global scope

    let qty = document.getElementById("payQty").value;

    let baseTotal = buyItem.price * qty;

    let finalTotal = baseTotal;

    

    if(activePromo) {

        let discount = finalTotal * (activePromo.percent / 100);

        finalTotal -= discount;

        

        document.getElementById("payPrice").innerHTML = `<span style="text-decoration:line-through;color:#aaa;">${baseTotal.toFixed(2)}</span> ${finalTotal.toFixed(2)}`;

    } else {

        document.getElementById("payPrice").textContent = finalTotal.toFixed(2);

    }

}

window.checkPromo = async function() { // Ensure global scope

    const code = document.getElementById("clientPromoInput").value.trim().toUpperCase();

    const stat = document.getElementById("promoStatus");

    

    // Check for restriction based on the item's parent category

    const parentCat = findItemById(buyItem.parentId);

    if (parentCat && parentCat.isPromoRestricted) {

        stat.textContent = '⚠️ لا يمكن استخدام كود خصم على هذا المنتج.';

        stat.style.color = "red";

        activePromo = null;

        window.updateCalc();

        return;

    }

    if(!code) {

        stat.textContent = 'تم إلغاء الخصم.';

        stat.style.color = "white";

        activePromo = null;

        window.updateCalc();

        return;

    }

    const q = query(collection(db, "promoCodes"), where("code", "==", code));

    const snap = await getDocs(q);

    

    if(!snap.empty) {

        const d = snap.docs[0].data();

        activePromo = { ...d, docId: snap.docs[0].id };

        stat.textContent = `✅ تم خصم ${d.percent}%`;

        stat.style.color = "lime";

        window.updateCalc();

    } else {

        stat.textContent = "⚠️ كود خطأ";

        stat.style.color = "red";

        activePromo = null;

        window.updateCalc();

    }

}

window.submitOrder = async function() { // Ensure global scope

    if(!selectedPaymentMethodKey) return alert("الرجاء اختيار وسيلة الدفع أولاً.");

    

    const qty = document.getElementById("payQty").value;

    const extra = document.getElementById("payFieldData").value;

    const wallet = document.getElementById("payWallet").value;

    const transferNumber = document.getElementById("transferNumberDisplay").textContent;

    if(transferNumber.includes("⚠️")) return alert("خطأ: لا يوجد رقم تحويل متاح لهذا الخيار.");

    if(!extra) return alert("الرجاء إدخال البيانات المطلوبة للسلعة.");

    if(wallet.length < 5) return alert("الرجاء إدخال رقم محفظتك للتحويل النقدي (مطلوب).");

    let originalTotal = buyItem.price * qty;

    let finalTotal = originalTotal;

    let discountAmount = 0;

    

    if(activePromo) {

        discountAmount = originalTotal * (activePromo.percent/100);

        finalTotal -= discountAmount;

    }

    

    const paymentInfo = paymentConfig.carriers[selectedPaymentMethodKey]?.name || 'Cash Transfer (Unknown)';

    try {

        await addDoc(collection(db, "orders"), {

            item: buyItem.name, itemId: buyItem.id, price: finalTotal, qty: qty,

            payment: paymentInfo,

            transferTo: transferNumber, 

            wallet: wallet, 

            extra: extra, status: "Pending", date: new Date().toISOString(),

            

            // بيانات البرومو والعمولة الاحترافية

            originalPrice: buyItem.price,

            baseTotal: originalTotal,

            discount: discountAmount,

            promoCode: activePromo ? activePromo.code : null,

            affiliateId: activePromo ? activePromo.affiliate : null,

            commissionRate: activePromo ? PROMO_COMMISSION_PERCENT : 0

        });

        document.getElementById("paymentView").classList.remove("active");

        document.getElementById("successView").style.display = "flex";

    } catch(e) {

        alert("خطأ في تأكيد الطلب: " + e.message);

    }

}

// --- 7. التنقل ---

window.goHome = function() { // Ensure global scope

    document.querySelectorAll(".view-section").forEach(e => e.classList.remove("active"));

    document.getElementById("storeView").classList.add("active");

    document.getElementById("successView").style.display = "none";

    document.getElementById("searchResultArea").innerHTML = "";

    window.renderMainCategories();

}

window.goHomeFromSuccess = function() { // Ensure global scope

    window.goHome();

}

// --- 8. المشرف --- 

window.checkAdmin = function() { // Ensure global scope

    if(document.getElementById("adminPass").value === ADMIN_KEY) {

        document.getElementById("adminLoginModal").style.display = "none";

        document.getElementById("storeView").classList.remove("active");

        document.getElementById("adminView").classList.add("active");

        window.loadAdminParents();

        window.loadPromoList();

        window.renderPaymentConfigAdmin(); 

        window.loadOrders(); 

    } else {

        alert("كلمة مرور المشرف غير صحيحة.");

    }

}

// ************ PROFESSIONAL ORDER MANAGEMENT FUNCTIONS ************

window.loadOrders = async function() { // Ensure global scope

    const listDiv = document.getElementById("ordersListContent");

    listDiv.innerHTML = "<p style='color:yellow;'>جاري تحميل الطلبات...</p>";

    

    try {

        const q = query(collection(db, "orders")); 

        const snap = await getDocs(q);

        if (snap.empty) {

            listDiv.innerHTML = "<p style='color:lime;'>لا توجد طلبات حالياً.</p>";

            return;

        }

        let html = `

            <table class="admin-orders-table">

                <thead>

                    <tr>

                        <th>الطلب</th>

                        <th>المبلغ</th>

                        <th>التحويل لـ</th>

                        <th>رقم العميل</th>

                        <th>البيانات المطلوبة</th>

                        <th>الخصم/العمولة</th>

                        <th>الحالة</th>

                        <th>إجراء</th>

                    </tr>

                </thead>

                <tbody>

        `;

        snap.docs.forEach(d => {

            const order = d.data();

            const docId = d.id;

            const date = order.date ? new Date(order.date).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }) : 'غير معروف';

            const statusClass = `status-${order.status.toLowerCase()}`;

            

            const commissionInfo = order.promoCode ? 

                `كود: ${order.promoCode}<br>خصم: ${order.discount.toFixed(2)} ج<br>عمولة لـ ${order.affiliateId || 'عام'} (${(order.commissionRate * 100).toFixed(0)}%)` : 

                'لا يوجد خصم';

            html += `

                <tr class="${statusClass}">

                    <td>

                        **${order.item}** (x${order.qty})

                        <br><span style="font-size:10px; color:#aaa;">ID: ${order.itemId} - ${date}</span>

                        <br><span style="font-size:10px; color:#999;">طريقة: ${order.payment}</span>

                    </td>

                    <td>

                        <b style="color:lime;">${order.price.toFixed(2)} ج</b>

                        <br><span style="text-decoration:line-through; font-size:10px; color:#aaa;">(${order.baseTotal.toFixed(2)} ج)</span>

                    </td>

                    <td><b style="color:red; font-size:14px;">${order.transferTo}</b></td>

                    <td>${order.wallet}</td>

                    <td><textarea style="width:120px; height:50px; font-size:10px; text-align:right; color:#000; background:#eee;">${order.extra}</textarea></td>

                    <td style="font-size:10px;">${commissionInfo}</td>

                    <td>${order.status === 'Pending' ? 'معلق' : (order.status === 'Completed' ? 'مكتمل' : 'ملغى')}</td>

                    <td>

                        <select id="status_select_${docId}" onchange="updateOrderStatus('${docId}', this.value)" style="width:100px; font-size:10px; padding:3px; margin-bottom:5px;">

                            <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>معلق</option>

                            <option value="Completed" ${order.status === 'Completed' ? 'selected' : ''}>مكتمل</option>

                            <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>ملغى</option>

                        </select>

                        <button onclick="deleteOrder('${docId}')" style="background:#555; color:white; padding:3px 8px; font-size:10px; width:100px;">حذف</button>

                    </td>

                </tr>

            `;

        });

        html += `

                </tbody>

            </table>

        `;

        listDiv.innerHTML = html;

    } catch (e) {

        listDiv.innerHTML = `<p style='color:red;'>خطأ في تحميل الطلبات: ${e.message}</p>`;

    }

}

window.updateOrderStatus = async function(docId, newStatus) { // Ensure global scope

    const orderRef = doc(db, "orders", docId);

    try {

        const orderSnap = await getDoc(orderRef);

        const order = orderSnap.data();

        if (newStatus === "Completed" && order.status !== "Completed") {

            if (order.promoCode && order.affiliateId) {

                const commission = order.price * order.commissionRate; 

                

                const q = query(collection(db, "promoCodes"), where("code", "==", order.promoCode));

                const snap = await getDocs(q);

                

                if (!snap.empty) {

                    const promoDocId = snap.docs[0].id;

                    const promoRef = doc(db, "promoCodes", promoDocId);

                    

                    await updateDoc(promoRef, { 

                        earnings: increment(commission),

                        completedOrders: increment(1)

                    });

                    

                    alert(`تم إيداع عمولة ${commission.toFixed(2)} ج للمسوق: ${order.affiliateId}`);

                }

            }

        }

        

        await updateDoc(orderRef, { status: newStatus });

        alert(`تم تحديث حالة الطلب ${docId} إلى: ${newStatus}`);

        window.loadOrders();

        

    } catch (e) {

        alert("خطأ في تحديث الحالة وحساب العمولة: " + e.message);

    }

}

window.deleteOrder = async function(docId) { // Ensure global scope

    if(confirm("هل أنت متأكد من حذف هذا الطلب نهائياً؟")) {

         const orderRef = doc(db, "orders", docId);

         try {

             await deleteDoc(orderRef);

             alert("تم حذف الطلب بنجاح.");

             window.loadOrders();

         } catch(e) {

             alert("خطأ في حذف الطلب: " + e.message);

         }

    }

}

// ************ ADMIN PAYMENT MANAGEMENT FUNCTIONS ************

window.renderPaymentConfigAdmin = function() { // Ensure global scope

    // Vodafone Cash List

    const vodaList = document.getElementById("adminVodafoneList");

    vodaList.innerHTML = "";

    (paymentConfig.vodafoneCashNumbers || []).forEach((number, index) => {

        const li = document.createElement("li");

        li.innerHTML = `<span>${number}</span> <button onclick="deleteVodafoneCashNumber(${index})" style="background:red; color:white; padding:3px 8px; font-size:10px;">حذف</button>`;

        vodaList.appendChild(li);

    });

    // Other Carriers Config

    const carrierArea = document.getElementById("carrierConfigArea");

    carrierArea.innerHTML = "";

    const carriers = paymentConfig.carriers || {};

    for (const key in defaultPaymentConfig.carriers) { 

        const carrierData = carriers[key] || defaultPaymentConfig.carriers[key];

        

        const isVoda = (key === 'voda');

        

        carrierArea.innerHTML += `

            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; border-bottom:1px dotted #444; padding-bottom:5px; flex-wrap:wrap;">

                <label style="width:30%; text-align:right;">${carrierData.name}:</label>

                <input type="text" id="carrier_number_${key}" value="${isVoda ? 'يتم السحب من القائمة العشوائية' : (carrierData.number || '')}" placeholder="رقم المحفظة" style="width:${isVoda ? '60%' : '30%'}; margin:5px 0;" ${isVoda ? 'disabled' : ''}>

                <input type="text" id="carrier_fields_${key}" value="${carrierData.fields || 'رقم هاتف العميل'}" placeholder="رسالة الحقل المطلوب" style="width:30%; margin:5px 0;">

                <label style="width:30%; text-align:left; display:flex; align-items:center; justify-content:center; margin:5px 0;">

                    <input type="checkbox" id="carrier_active_${key}" ${carrierData.active ? 'checked' : ''} style="width:20px; margin-left:5px;">

                    مفعل

                </label>

            </div>

        `;

    }

}

window.addVodafoneCashNumber = async function() { // Ensure global scope

    const input = document.getElementById("newVodaCashNumber");

    const newNumber = input.value.trim();

    if (!newNumber || (paymentConfig.vodafoneCashNumbers || []).includes(newNumber)) {

        alert("الرقم غير صالح أو موجود بالفعل!");

        return;

    }

    if (!paymentConfig.vodafoneCashNumbers) {

        paymentConfig.vodafoneCashNumbers = [];

    }

    paymentConfig.vodafoneCashNumbers.push(newNumber);

    await savePaymentConfig();

    input.value = '';

    alert("تم إضافة الرقم بنجاح!");

}

window.deleteVodafoneCashNumber = async function(index) { // Ensure global scope

    if ((paymentConfig.vodafoneCashNumbers || []).length === 1 && paymentConfig.carriers.voda.active) {

        alert("يجب أن يبقى رقم فودافون كاش واحد على الأقل إذا كانت الخدمة مفعلة، أو قم بتعطيلها أولاً.");

        return;

    }

    if (confirm("هل أنت متأكد من حذف هذا الرقم؟")) {

        paymentConfig.vodafoneCashNumbers.splice(index, 1);

        await savePaymentConfig();

        alert("تم الحذف.");

    }

}

window.saveCarrierConfig = async function() { // Ensure global scope

    const newCarriersConfig = JSON.parse(JSON.stringify(paymentConfig.carriers || defaultPaymentConfig.carriers));

    

    for (const key in defaultPaymentConfig.carriers) {

        const numberInput = document.getElementById(`carrier_number_${key}`);

        const fieldsInput = document.getElementById(`carrier_fields_${key}`);

        const activeCheck = document.getElementById(`carrier_active_${key}`);

        if (activeCheck) {

            newCarriersConfig[key] = {

                number: key === 'voda' ? null : numberInput.value.trim(), 

                fields: fieldsInput.value.trim(),

                active: activeCheck.checked,

                name: defaultPaymentConfig.carriers[key].name 

            };

        }

    }

    

    paymentConfig.carriers = newCarriersConfig;

    await savePaymentConfig();

    alert("تم حفظ إعدادات شركات الاتصالات بنجاح!");

}

async function savePaymentConfig() {

    const docRef = doc(db, "settings", "payment_config");

    await setDoc(docRef, paymentConfig);

    window.renderPaymentConfigAdmin(); 

    loadPaymentConfig();

}

// --- باقي وظائف المشرف (إدارة المتجر والبرومو) --- 

window.loadAdminParents = function() { // Ensure global scope

    const sel = document.getElementById("adminParentSelect");

    sel.innerHTML = "<option value='ROOT'>-- قسم رئيسي جديد --</option>";

    

    function traverse(list, prefix) {

        list.forEach(el => {

            let opt = document.createElement("option");

            opt.value = el.id;

            const promoRestrictedTag = el.isPromoRestricted ? ' (❌ خصم)' : '';

            opt.textContent = prefix + el.name + ` (ID: ${el.id})${promoRestrictedTag}`;

            sel.appendChild(opt);

            if(el.subs) traverse(el.subs, prefix + "--");

        });

    }

    traverse(storeData, "");

}

window.toggleItemFields = function() { // Ensure global scope

    const isItem = document.getElementById("isItemCheck").checked;

    document.getElementById("itemInputs").style.display = isItem ? "block" : "none";

}

window.saveNewItem = async function() { // Ensure global scope

    const parentId = document.getElementById("adminParentSelect").value;

    const name = document.getElementById("newName").value;

    const isItem = document.getElementById("isItemCheck").checked;

    if(!name) return alert("الاسم مطلوب");

    if(isItem && (!document.getElementById("newPrice").value || !document.getElementById("newStock").value)) return alert("المبلغ والكمية مطلوبة للمنتج");

    const newItem = {

        name: name,

        id: isItem ? ("id_" + Math.floor(Math.random()*10000) + Date.now().toString().slice(-4)) : ("cat_" + Math.floor(Math.random()*1000) + Date.now().toString().slice(-4)),

        parentId: parentId,

    };

    if(isItem) {

        newItem.price = Number(document.getElementById("newPrice").value);

        newItem.stock = Number(document.getElementById("newStock").value);

        newItem.orderField = document.getElementById("newOrderMsg").value || "أدخل البيانات";

        newItem.image = document.getElementById("newImg").value;

        newItem.discountNote = document.getElementById("newDiscountMsg").value;

    } else {

        newItem.items = [];

        newItem.subs = [];

        const parent = findItemById(parentId);

        newItem.isPromoRestricted = parent ? parent.isPromoRestricted : false;

    }

    let added = false;

    if(parentId === "ROOT") {

        storeData.push(newItem);

        added = true;

    } else {

        function addTo(list) {

            for(let el of list) {

                if(el.id === parentId) {

                    if(isItem) {

                        if(!el.items) el.items = [];

                        el.items.push(newItem);

                    } else {

                        if(!el.subs) el.subs = [];

                        el.subs.push(newItem);

                    }

                    added = true; return;

                }

                if(el.subs) addTo(el.subs);

            }

        }

        addTo(storeData);

    }

    

    if(!added) return alert("فشل العثور على القسم الأب");

    await setDoc(doc(db, "settings", "storeData_v3"), { json: JSON.stringify(storeData) });

    alert("تم الحفظ!");

    document.getElementById("newName").value = '';

    document.getElementById("isItemCheck").checked = false;

    window.toggleItemFields();

    window.loadAdminParents();

}

window.deleteItemOrCategoryFromAdmin = async function() { // Ensure global scope

    const input = document.getElementById("deleteIdInput").value.trim();

    const statusDiv = document.getElementById("deleteStatus");

    statusDiv.textContent = "";

    if (!input) {

        statusDiv.textContent = "الرجاء إدخال ID أو اسم العنصر"; 

        return;

    }

    const idToDelete = findIdByNameOrId(input);

    if (!idToDelete) {

        statusDiv.textContent = `لم يتم العثور على العنصر بالاسم/ID: ${input}`;

        return;

    }

    if (!confirm(`تحذير! هل أنت متأكد من حذف العنصر: ${input} (ID: ${idToDelete}) بجميع محتوياته (إن وجدت)؟ لا يمكن التراجع عن هذا الإجراء.`)) return;

    function findAndDelete(list, id) {

        for (let i = 0; i < list.length; i++) {

            const el = list[i];

            if (el.id === id) {

                list.splice(i, 1);

                return true;

            }

            if (el.subs && findAndDelete(el.subs, id)) return true;

            if (el.items) {

                const itemIndex = el.items.findIndex(item => item.id === id);

                if (itemIndex > -1) {

                    el.items.splice(itemIndex, 1);

                    return true;

                }

            }

        }

        return false;

    }

    const success = findAndDelete(storeData, idToDelete);

    if (success) {

        await setDoc(doc(db, "settings", "storeData_v3"), { json: JSON.stringify(storeData) });

        statusDiv.textContent = `تم حذف العنصر ${input} بنجاح!`;

        document.getElementById("deleteIdInput").value = "";

        window.goHome();

        window.loadAdminParents(); 

    } else {

        statusDiv.textContent = `حدث خطأ في الحذف بعد العثور على ID: ${idToDelete}`; 

    }

}

window.toggleDiv = function(id) { // Ensure global scope

    const el = document.getElementById(id);

    if(el.classList.contains("hidden")) el.classList.remove("hidden");

    else el.classList.add("hidden");

}

window.createPromo = async function() { // Ensure global scope

    const code = document.getElementById("pCode").value.trim().toUpperCase();

    const pct = document.getElementById("pPercent").value;

    const aff = document.getElementById("pAffiliate").value;

    if(!code || !pct) return alert("بيانات ناقصة");

    const q = query(collection(db, "promoCodes"), where("code", "==", code));

    const snap = await getDocs(q);

    if(!snap.empty) return alert("الكود موجود بالفعل! يرجى اختيار حروف/أرقام مختلفة.");

    await addDoc(collection(db, "promoCodes"), {

        code: code, percent: Number(pct), affiliate: aff, earnings: 0

    });

    alert("تم الإنشاء");

    window.loadPromoList();

}

window.loadPromoList = async function() { // Ensure global scope

    const div = document.getElementById("promoListContent");

    div.innerHTML = "جاري التحميل...";

    const snap = await getDocs(collection(db, "promoCodes"));

    let html = "<ul style='text-align:right;'>";

    snap.forEach(d => {

        const v = d.data();

        html += `<li style="list-style:none; padding:5px; border-bottom:1px dashed #333;">**${v.code}** (${v.percent}%) - المسوق: ${v.affiliate || "لا يوجد"} - أرباح: <span style="color:lime">${v.earnings ? v.earnings.toFixed(2) : 0} ج</span> <button onclick="deletePromo('${d.id}')" style="background:red; color:white; padding:3px 8px; font-size:10px;">حذف</button></li>`;

    });

    html += "</ul>";

    div.innerHTML = html;

}

window.deletePromo = async function(docId) { // Ensure global scope

    if(!confirm("هل أنت متأكد من حذف كود الخصم هذا؟")) return;

    try {

        await deleteDoc(doc(db, "promoCodes", docId));

        alert("تم حذف كود الخصم بنجاح.");

        window.loadPromoList();

    } catch(e) { 

        alert("خطأ في الحذف: " + e.message); 

    }

}