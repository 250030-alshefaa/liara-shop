// LIARA - one shared script for all four pages

// ===== PART 1: Product filter (Products page) =====
const productIds = [
  "bear-keychain", "cherry-keychain", "chick-keychain", "jellyfish-keychain",
  "frog-doll", "duck-doll", "bunny-doll", "orange-doll",
  "red-scarf", "piano-scarf", "brown-scarf", "star-set"
];

const typeFilter = document.getElementById("type-filter");

// Show only the products that match the chosen type
function filterProducts() {
  const chosenType = typeFilter.value;

  productIds.forEach(function (id) {
    const card = document.getElementById(id);
    card.hidden = chosenType !== "all" && card.dataset.type !== chosenType;
  });
}

// Run this only on the page that has the filter
if (typeFilter) {
  // A Home page link such as products.html?type=dolls selects that type
  const linkType = new URLSearchParams(window.location.search).get("type");
  if (["keychains", "dolls", "scarves"].includes(linkType)) {
    typeFilter.value = linkType;
  }

  typeFilter.addEventListener("change", filterProducts);
  filterProducts();
}

// ===== PART 2: Add to cart (Products page) =====

// Read a saved list from this browser (empty list if there is none)
function loadList(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

// Save a list in this browser
function saveList(key, list) {
  localStorage.setItem(key, JSON.stringify(list));
}

let messageTimer;

// Put one product, in the chosen colour, into the cart
function addToCart(id) {
  const card = document.getElementById(id);
  const colour = document.getElementById("colour-" + id).value;
  const cart = loadList("liaraCart");

  // Same product and same colour: increase the quantity
  const match = cart.find(function (item) {
    return item.id === id && item.colour === colour;
  });

  if (match) {
    match.quantity += 1;
  } else {
    cart.push({
      id: id,
      name: card.dataset.name,
      price: Number(card.dataset.price),
      colour: colour,
      quantity: 1
    });
  }

  saveList("liaraCart", cart);

  // Change the page to confirm what happened
  const message = document.getElementById("shop-message");
  message.textContent = card.dataset.name + " (" + colour + ") added to your cart.";
  clearTimeout(messageTimer);
  messageTimer = setTimeout(function () {
    message.textContent = "";
  }, 4000);
}

// Connect every "Add to cart" button
if (typeFilter) {
  productIds.forEach(function (id) {
    document.getElementById("add-" + id).addEventListener("click", function () {
      addToCart(id);
    });
  });
}

// ===== PART 3: Cart, totals and demo payment (Cart page) =====
const cartList = document.getElementById("cart-items");
const paymentForm = document.getElementById("payment-form");

// Friendly error messages for each form box
const errorHints = {
  "card-name": "Enter the name (at least 3 letters).",
  "card-number": "Enter exactly 16 digits, with no spaces.",
  "card-expiry": "Use the format MM/YY, for example 08/28.",
  "card-cvv": "Enter exactly 3 digits."
};

// Show a red message under a box that has a mistake
function showFieldError(field) {
  const text = field.validity.valueMissing
    ? "This field is required."
    : errorHints[field.id] || field.validationMessage;
  document.getElementById(field.id + "-error").textContent = text;
  field.classList.add("invalid");
}

// Remove the red message
function clearFieldError(field) {
  const errorBox = document.getElementById(field.id + "-error");
  if (errorBox) {
    errorBox.textContent = "";
    field.classList.remove("invalid");
  }
}

// Work together with HTML5 validation on a form
function watchForm(form) {
  form.addEventListener("invalid", function (event) {
    showFieldError(event.target);
  }, true);

  form.addEventListener("input", function (event) {
    clearFieldError(event.target);
  });
}

// Add up price x quantity for every item
function cartTotal(cart) {
  return cart.reduce(function (sum, item) {
    return sum + item.price * item.quantity;
  }, 0);
}

// Make a small button for the cart list
function makeButton(text, label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;
  button.setAttribute("aria-label", label);
  button.addEventListener("click", action);
  return button;
}

// Change the quantity of one cart line (0 removes it)
function setQuantity(index, quantity) {
  const cart = loadList("liaraCart");
  if (quantity < 1) {
    cart.splice(index, 1);
  } else {
    cart[index].quantity = quantity;
  }
  saveList("liaraCart", cart);
  showCart();
}

// Draw the cart on the page
function showCart() {
  const cart = loadList("liaraCart");
  cartList.textContent = "";

  cart.forEach(function (item, index) {
    const row = document.createElement("li");
    const info = document.createElement("span");
    info.textContent = item.name + " (" + item.colour + "): " +
      (item.price * item.quantity).toFixed(3) + " OMR";

    const controls = document.createElement("span");
    const count = document.createElement("strong");
    count.textContent = " " + item.quantity + " ";

    controls.append(
      makeButton("−", "Decrease " + item.name, function () {
        setQuantity(index, item.quantity - 1);
      }),
      count,
      makeButton("+", "Increase " + item.name, function () {
        setQuantity(index, item.quantity + 1);
      }),
      " ",
      makeButton("Remove", "Remove " + item.name, function () {
        setQuantity(index, 0);
      })
    );

    row.append(info, controls);
    cartList.appendChild(row);
  });

  document.getElementById("cart-empty").hidden = cart.length > 0;
  document.getElementById("cart-total").textContent = cartTotal(cart).toFixed(3);
}

// Draw the list of past demo orders
function showHistory() {
  const orders = loadList("liaraOrders");
  const list = document.getElementById("order-history");
  list.textContent = "";

  orders.forEach(function (order) {
    const row = document.createElement("li");
    row.textContent = order.date + ": " + order.items + ". Total " + order.total + " OMR";
    list.appendChild(row);
  });

  document.getElementById("history-empty").hidden = orders.length > 0;
}

// Demo payment: card details are never saved or sent
function payDemo(event) {
  event.preventDefault(); // stay on this page

  const message = document.getElementById("payment-message");
  const cart = loadList("liaraCart");

  if (cart.length === 0) {
    message.className = "error";
    message.textContent = "Your cart is empty. Add a product first.";
    return;
  }

  const orders = loadList("liaraOrders");
  orders.unshift({
    date: new Date().toLocaleDateString("en-GB"),
    items: cart.map(function (item) {
      return item.quantity + " x " + item.name + " (" + item.colour + ")";
    }).join(", "),
    total: cartTotal(cart).toFixed(3)
  });

  saveList("liaraOrders", orders);
  saveList("liaraCart", []);
  paymentForm.reset();
  showCart();
  showHistory();

  message.className = "message";
  message.textContent = "Demo payment successful. Thank you for your order!";
}

// Run this only on the Cart page
if (cartList) {
  watchForm(paymentForm);
  paymentForm.addEventListener("submit", payDemo);
  showCart();
  showHistory();
}

// ===== PART 4: Account profile form (Account page) =====
const accountForm = document.getElementById("account-form");

// Friendly error messages for each form box
const accountHints = {
  "full-name": "Enter your name (at least 3 letters).",
  "email": "Enter an email like name@example.com.",
  "phone": "Enter exactly 8 digits.",
  "password": "Use at least 8 characters.",
  "confirm-password": "The two passwords must match.",
  "region": "Please choose your governorate.",
  "address": "Enter your address (at least 5 characters)."
};

// Show a red message under a box that has a mistake
function showAccountError(field) {
  const text = field.validity.valueMissing
    ? "This field is required."
    : accountHints[field.id] || field.validationMessage;
  document.getElementById(field.id + "-error").textContent = text;
  field.classList.add("invalid");
}

// Check that both passwords are the same
function checkPasswords() {
  const confirmBox = document.getElementById("confirm-password");
  const same = confirmBox.value === document.getElementById("password").value;
  confirmBox.setCustomValidity(same ? "" : "Passwords do not match");
}

// Fill the form with details saved earlier (the password is never saved)
function loadProfile() {
  let profile = {};
  try {
    profile = JSON.parse(localStorage.getItem("liaraProfile")) || {};
  } catch (error) {
    profile = {};
  }
  ["full-name", "email", "phone", "region", "address"].forEach(function (id) {
    if (profile[id]) {
      document.getElementById(id).value = profile[id];
    }
  });
}

// Save the profile and tell the user
function saveProfile(event) {
  event.preventDefault(); // stay on this page

  const profile = {};
  ["full-name", "email", "phone", "region", "address"].forEach(function (id) {
    profile[id] = document.getElementById(id).value;
  });
  localStorage.setItem("liaraProfile", JSON.stringify(profile));

  document.getElementById("password").value = "";
  document.getElementById("confirm-password").value = "";

  const message = document.getElementById("account-message");
  message.className = "message";
  message.textContent = "Profile saved in this browser. Your password was not saved.";
}

// Remove saved details
function clearProfile() {
  localStorage.removeItem("liaraProfile");
  accountForm.reset();
  const message = document.getElementById("account-message");
  message.className = "message";
  message.textContent = "Your saved details were deleted.";
}

// Run this only on the Account page
if (accountForm) {
  watchForm(accountForm);
  // Use the account messages on this page
  accountForm.addEventListener("invalid", function (event) {
    showAccountError(event.target);
  }, true);
  document.getElementById("password").addEventListener("input", checkPasswords);
  document.getElementById("confirm-password").addEventListener("input", checkPasswords);
  accountForm.addEventListener("submit", saveProfile);
  document.getElementById("clear-profile").addEventListener("click", clearProfile);
  loadProfile();
}