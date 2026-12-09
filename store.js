(function (global) {
  "use strict";

  var STORAGE_KEY = "generic-store:data:v1";

  var DEFAULT_PRODUCT = {
    name: "Wireless Headphones",
    price: 79.99,
    stock: 12,
    description:
      "Comfortable over-ear wireless headphones with up to 30 hours of battery life and a built-in microphone."
  };

  var DEFAULT_SETTINGS = {
    storeName: "My Store",
    currency: "USD",
    lowStockThreshold: 5
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function toPrice(value) {
    var n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function toCount(value) {
    var n = Math.floor(Number(value));
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function readLocal() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (error) {
      return null;
    }
  }

  function merge(product, settings) {
    var p = Object.assign({}, DEFAULT_PRODUCT, product || {});
    var s = Object.assign({}, DEFAULT_SETTINGS, settings || {});

    p.name = String(p.name == null ? "" : p.name).trim() || DEFAULT_PRODUCT.name;
    p.price = toPrice(p.price);
    p.stock = toCount(p.stock);
    p.description = String(p.description == null ? "" : p.description).trim();

    s.storeName =
      String(s.storeName == null ? "" : s.storeName).trim() ||
      DEFAULT_SETTINGS.storeName;
    s.currency = String(s.currency || DEFAULT_SETTINGS.currency).toUpperCase();
    s.lowStockThreshold = toCount(s.lowStockThreshold);

    return { product: p, settings: s };
  }

  function getLocal() {
    return readLocal();
  }

  function getData() {
    var local = readLocal();
    return local
      ? merge(local.product, local.settings)
      : merge(null, null);
  }

  function saveData(data) {
    var normalized = merge(data && data.product, data && data.settings);
    global.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return normalized;
  }

  function resetData() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      /* ignore */
    }
  }

  function hasLocal() {
    return readLocal() !== null;
  }

  function formatPrice(amount, currency) {
    var n = Number(amount);
    if (!Number.isFinite(n)) n = 0;
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: currency || "USD",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(n);
    } catch (error) {
      return "$" + n.toFixed(2);
    }
  }

  // Seeds are loaded from product.json / settings.json when the page is served
  // over http(s). Opening the files directly (file://) cannot fetch them, so the
  // embedded defaults are used instead.
  function loadRemote() {
    if (!global.fetch || !/^https?:$/.test(global.location.protocol)) {
      return Promise.resolve(null);
    }

    var getJSON = function (url) {
      return fetch(url, { cache: "no-store" }).then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      });
    };

    return Promise.all([getJSON("product.json"), getJSON("settings.json")])
      .then(function (results) {
        return { product: results[0], settings: results[1] };
      })
      .catch(function () {
        return null;
      });
  }

  global.Store = {
    STORAGE_KEY: STORAGE_KEY,
    DEFAULT_PRODUCT: DEFAULT_PRODUCT,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    clone: clone,
    merge: merge,
    getLocal: getLocal,
    getData: getData,
    saveData: saveData,
    resetData: resetData,
    hasLocal: hasLocal,
    formatPrice: formatPrice,
    loadRemote: loadRemote
  };
})(window);
