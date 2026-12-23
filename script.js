
const ROOM_PRICE = 18900;

let reservations = JSON.parse(
    localStorage.getItem("aureliaReservations") || "[]"
);

const $ = id => document.getElementById(id);

const today = new Date();
today.setHours(0, 0, 0, 0);

const todayString = formatDate(today);

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function displayDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString(
        "en-IN",
        { day: "2-digit", month: "short", year: "numeric" }
    );
}

function money(amount) {
    return "₹" + Number(amount).toLocaleString("en-IN");
}

function getNights(checkin, checkout) {
    const start = new Date(checkin + "T00:00:00");
    const end = new Date(checkout + "T00:00:00");

    return Math.round((end - start) / 86400000);
}

// SET MINIMUM DATES
$("checkin").min = todayString;
$("checkout").min = todayString;
$("modalCheckin").min = todayString;
$("modalCheckout").min = todayString;

// UPDATE CHECKOUT MINIMUM
function updateCheckoutMinimum(checkinId, checkoutId) {
    const checkin = $(checkinId);
    const checkout = $(checkoutId);

    checkin.addEventListener("change", () => {
        checkout.min = checkin.value || todayString;

        if (checkout.value && checkout.value <= checkin.value) {
            checkout.value = "";
        }
    });
}

updateCheckoutMinimum("checkin", "checkout");
updateCheckoutMinimum("modalCheckin", "modalCheckout");

// CHECK AVAILABILITY
$("availabilityForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const checkin = $("checkin").value;
    const checkout = $("checkout").value;
    const guests = Number($("guests").value);

    if (!checkin || !checkout) {
        alert("Please select both dates.");
        return;
    }

    const nights = getNights(checkin, checkout);

    if (checkin < todayString || nights <= 0) {
        alert("Please select valid future dates.");
        return;
    }

    updateSummary(checkin, checkout, guests);

    $("availabilityMessage").textContent =
        `✓ Your stay is ready! ${nights} nights selected.`;

    $("modalCheckin").value = checkin;
    $("modalCheckout").value = checkout;
    $("modalGuests").value = String(guests);

    $("summaryTotal").textContent = money(
        nights * ROOM_PRICE
    );

    $("modalTotal").textContent = money(
        nights * ROOM_PRICE
    );
});

// UPDATE STAY SUMMARY
function updateSummary(checkin, checkout, guests) {
    const nights = getNights(checkin, checkout);

    $("summaryCheckin").textContent = displayDate(checkin);
    $("summaryCheckout").textContent = displayDate(checkout);
    $("summaryGuests").textContent = guests + (guests === 1 ? " guest" : " guests");
    $("summaryNights").textContent = nights + (nights === 1 ? " night" : " nights");
    $("summaryTotal").textContent = money(nights * ROOM_PRICE);
}

// OPEN RESERVATION
function openReservation() {
    const checkin = $("checkin").value;
    const checkout = $("checkout").value;

    if (checkin && checkout && checkout > checkin) {
        $("modalCheckin").value = checkin;
        $("modalCheckout").value = checkout;
        $("modalGuests").value = $("guests").value;
    } else {
        $("modalCheckin").value = "";
        $("modalCheckout").value = "";
        $("modalGuests").value = "2";
    }

    updateModalTotal();

    $("reservationModal").classList.add("show");
    document.body.style.overflow = "hidden";
}

// CLOSE RESERVATION
function closeReservation() {
    $("reservationModal").classList.remove("show");
    document.body.style.overflow = "";
}

// UPDATE MODAL TOTAL
function updateModalTotal() {
    const checkin = $("modalCheckin").value;
    const checkout = $("modalCheckout").value;

    if (!checkin || !checkout || checkout <= checkin) {
        $("modalTotal").textContent = money(0);
        return;
    }

    const nights = getNights(checkin, checkout);
    $("modalTotal").textContent = money(nights * ROOM_PRICE);
}

$("modalCheckin").addEventListener("change", updateModalTotal);
$("modalCheckout").addEventListener("change", updateModalTotal);

// BOOK ROOM
$("reservationForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const name = $("fullName").value.trim();
    const email = $("email").value.trim();
    const checkin = $("modalCheckin").value;
    const checkout = $("modalCheckout").value;
    const guests = Number($("modalGuests").value);

    if (!name || !email || !checkin || !checkout) {
        alert("Please complete all details.");
        return;
    }

    if (checkin < todayString || checkout <= checkin) {
        alert("Please select valid future dates.");
        return;
    }

    const nights = getNights(checkin, checkout);

    const reservation = {
        id: "AUR-" + Date.now(),
        name,
        email,
        checkin,
        checkout,
        guests,
        nights,
        total: nights * ROOM_PRICE,
        status: "Confirmed"
    };

    reservations.push(reservation);
    saveReservations();
    displayReservations();

    updateSummary(checkin, checkout, guests);

    $("checkin").value = checkin;
    $("checkout").value = checkout;
    $("guests").value = String(guests);

    closeReservation();
    $("reservationForm").reset();

    alert("Reservation created successfully! Welcome to Aurelia Grand.");

    $("myReservations").scrollIntoView({
        behavior: "smooth"
    });
});

// SAVE RESERVATIONS
function saveReservations() {
    localStorage.setItem(
        "aureliaReservations",
        JSON.stringify(reservations)
    );
}

// DISPLAY RESERVATIONS
function displayReservations() {
    const list = $("reservationList");

    if (reservations.length === 0) {
        list.innerHTML = '<p class="empty">Your reservations will appear here.</p>';
        return;
    }

    list.innerHTML = reservations.map(item => `
        <div class="reservation-item">
            <h3>Garden Suite — Aurelia Grand</h3>

            <p>Reservation ID: ${escapeHTML(item.id)}</p>
            <p>Guest: ${escapeHTML(item.name)}</p>
            <p>Email: ${escapeHTML(item.email)}</p>
            <p>Check-in: ${escapeHTML(displayDate(item.checkin))}</p>
            <p>Check-out: ${escapeHTML(displayDate(item.checkout))}</p>
            <p>Guests: ${item.guests}</p>
            <p>Nights: ${item.nights}</p>
            <p>Total: <strong>${money(item.total)}</strong></p>
            <p>Status: ${escapeHTML(item.status)}</p>

            <button onclick="cancelReservation('${escapeHTML(item.id)}')">
                Cancel reservation
            </button>
        </div>
    `).join("");
}

// SAFE TEXT OUTPUT
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// CANCEL RESERVATION
function cancelReservation(id) {
    if (!confirm("Are you sure you want to cancel this reservation?")) {
        return;
    }

    reservations = reservations.filter(item => item.id !== id);

    saveReservations();
    displayReservations();

    alert("Reservation cancelled successfully.");
}

// CLOSE MODAL ON OUTSIDE CLICK
$("reservationModal").addEventListener("click", function(e) {
    if (e.target === this) {
        closeReservation();
    }
});

// INITIAL LOAD
displayReservations();
