/**
 * DhruvLabs PDF store.
 * Buy: create order on our server -> Razorpay checkout -> our server verifies -> Download button.
 * Download again: phone number used at payment -> list of bought PDFs -> Download buttons.
 * Every download asks the server for a fresh short-lived link to the private file.
 */
(function () {
  "use strict";

  var toastEl = document.getElementById("pdf-toast");
  var toastTimer;
  function toast(text) {
    if (!toastEl) return alert(text);
    toastEl.textContent = text;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.hidden = true; }, 6000);
  }

  function post(path, body) {
    return fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {}),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
        return data;
      });
    });
  }

  var checkoutLoading;
  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    if (checkoutLoading) return checkoutLoading;
    checkoutLoading = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = resolve;
      s.onerror = function () { checkoutLoading = null; reject(new Error("Could not load the payment window. Check your internet and try again.")); };
      document.head.appendChild(s);
    });
    return checkoutLoading;
  }

  function download(paymentId, btn, msgEl) {
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Preparing…";
    if (msgEl) msgEl.textContent = "";
    return post("/api/download", { payment_id: paymentId })
      .then(function (data) { window.location.href = data.url; })
      .catch(function (e) { if (msgEl) msgEl.textContent = e.message; else toast(e.message); })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  }

  /* ---------------- After payment ---------------- */
  var dialog = document.getElementById("buy-done");
  var doneBtn = document.getElementById("buy-done-download");
  var doneMsg = document.getElementById("buy-done-msg");
  var currentPaymentId = null;

  function showDone(result) {
    currentPaymentId = result.payment_id;
    document.getElementById("buy-done-name").textContent = result.title;
    document.getElementById("buy-done-hint").textContent = result.phone_hint
      ? "Want it again later? Use “Download again” with your phone number ending in " + result.phone_hint + "."
      : "Want it again later? Use “Download again” with the phone number you paid with.";
    doneMsg.textContent = "";
    if (dialog && dialog.showModal) dialog.showModal();
    else if (dialog) dialog.setAttribute("open", "");
  }

  if (doneBtn) doneBtn.addEventListener("click", function () {
    if (currentPaymentId) download(currentPaymentId, doneBtn, doneMsg);
  });
  var closeBtn = document.getElementById("buy-done-close");
  if (closeBtn) closeBtn.addEventListener("click", function () {
    if (dialog.close) dialog.close(); else dialog.removeAttribute("open");
  });

  /* ---------------- Buy ---------------- */
  function buy(slug, btn) {
    var label = btn.textContent;
    function reset() { btn.disabled = false; btn.textContent = label; }
    btn.disabled = true;
    btn.textContent = "Opening…";

    Promise.all([post("/api/create-order", { slug: slug }), loadCheckout()])
      .then(function (r) {
        var order = r[0];
        var rzp = new window.Razorpay({
          key: order.key_id,
          order_id: order.order_id,
          amount: order.amount,
          currency: order.currency,
          name: "DhruvLabs",
          description: order.title,
          theme: { color: "#10131a" },
          modal: { ondismiss: reset },
          handler: function (resp) {
            btn.textContent = "Checking payment…";
            post("/api/verify-payment", resp)
              .then(showDone)
              .catch(function (e) { toast(e.message); })
              .then(reset);
          },
        });
        rzp.on("payment.failed", function (resp) {
          toast((resp && resp.error && resp.error.description) || "Payment failed. No money was taken. Please try again.");
        });
        rzp.open();
      })
      .catch(function (e) { toast(e.message); reset(); });
  }

  document.querySelectorAll("[data-buy]").forEach(function (btn) {
    btn.addEventListener("click", function () { buy(btn.getAttribute("data-buy"), btn); });
  });

  /* ---------------- Download again ---------------- */
  var form = document.getElementById("again-form");
  var list = document.getElementById("again-list");
  var againMsg = document.getElementById("again-msg");

  if (form) form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var phone = form.phone.value.replace(/\D/g, "");
    list.innerHTML = "";
    if (phone.length < 10) { againMsg.textContent = "Please type your 10-digit phone number."; return; }
    var submit = form.querySelector("button");
    submit.disabled = true;
    againMsg.textContent = "Looking…";
    post("/api/my-pdfs", { phone: phone })
      .then(function (data) {
        if (!data.items.length) {
          againMsg.textContent = "No PDFs found for this number. Use the same number you typed when you paid.";
          return;
        }
        againMsg.textContent = data.items.length === 1 ? "1 PDF found." : data.items.length + " PDFs found.";
        data.items.forEach(function (item) {
          var li = document.createElement("li");
          var name = document.createElement("span");
          name.textContent = item.title;
          var b = document.createElement("button");
          b.type = "button";
          b.className = "btn btn-primary btn-sm";
          b.textContent = "Download";
          b.addEventListener("click", function () { download(item.payment_id, b, againMsg); });
          li.appendChild(name);
          li.appendChild(b);
          list.appendChild(li);
        });
      })
      .catch(function (e) { againMsg.textContent = e.message; })
      .then(function () { submit.disabled = false; });
  });
})();
