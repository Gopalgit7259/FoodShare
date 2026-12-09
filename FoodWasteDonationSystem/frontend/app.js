/* =========================================
   FOODSHARE FRONTEND APPLICATION
   ========================================= */

const API_URL = "http://localhost:3000/api";


/* =========================================
   REGISTRATION
   ========================================= */

const registerForm =
    document.getElementById("registerForm");


if (registerForm) {

    registerForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            const name =
                document.getElementById("fullName").value.trim();

            const phone =
                document.getElementById("phone").value.trim();

            const email =
                document.getElementById("registerEmail").value.trim();

            const role =
                document.getElementById("registerRole").value;

            const organization =
                document.getElementById("organization").value.trim();

            const address =
                document.getElementById("address").value.trim();

            const password =
                document.getElementById("registerPassword").value;

            const confirmPassword =
                document.getElementById("confirmPassword").value;


            /* PASSWORD CHECK */

            if (password !== confirmPassword) {

                alert("Passwords do not match.");

                return;

            }


            /* NGO CHECK */

            if (
                role === "ngo" &&
                organization === ""
            ) {

                alert(
                    "Please enter your organization name."
                );

                return;

            }


            /* PHONE CHECK */

            if (!/^[0-9]{10}$/.test(phone)) {

                alert(
                    "Please enter a valid 10-digit phone number."
                );

                return;

            }


            try {

                const response =
                    await fetch(
                        `${API_URL}/register`,
                        {

                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({

                                name,

                                phone,

                                email,

                                role,

                                organization,

                                address,

                                password

                            })

                        }
                    );


                const result =
                    await response.json();


                if (!response.ok) {

                    alert(
                        result.message ||
                        "Registration failed."
                    );

                    return;

                }


                alert(
                    "Account created successfully!"
                );


                /* Go to login */

                window.location.href =
                    "login.html";


            } catch (error) {

                console.error(error);

                alert(
                    "Unable to connect to the FoodShare server. Make sure the backend is running."
                );

            }

        }
    );

}

/* =========================================
   LOGIN
   ========================================= */

const loginForm =
    document.getElementById("loginForm");


if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            const email =
                document.getElementById("email")
                    .value
                    .trim();

            const password =
                document.getElementById("password")
                    .value;

            const role =
                document.getElementById("role")
                    .value;


            /* CHECK ROLE */

            if (!role) {

                alert(
                    "Please select your role."
                );

                return;

            }


            try {

                const response =
                    await fetch(
                        `${API_URL}/login`,
                        {

                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({

                                email,

                                password,

                                role

                            })

                        }
                    );


                const result =
                    await response.json();


                /* LOGIN FAILED */

                if (!response.ok) {

                    alert(
                        result.message ||
                        "Login failed."
                    );

                    return;

                }


                /* SAVE USER INFORMATION */

                localStorage.setItem(
                    "foodshareUser",
                    JSON.stringify(result.user)
                );


                alert(
                    `Welcome ${result.user.name}! Login successful.`
                );


                /* ROLE BASED REDIRECTION */

                if (result.user.role === "donor") {

                    window.location.href =
                        "donor.html";

                }

                else if (
                    result.user.role === "ngo"
                ) {

                    window.location.href =
                        "ngo.html";

                }

                else if (
                    result.user.role === "volunteer"
                ) {

                    window.location.href =
                        "volunteer.html";

                }

                else if (
                    result.user.role === "admin"
                ) {

                    window.location.href =
                        "admin.html";

                }


            } catch (error) {

                console.error(error);

                alert(
                    "Unable to connect to the FoodShare server. Please make sure the backend is running."
                );

            }

        }
    );

}
/* =========================================
   DONOR DASHBOARD
   ========================================= */

const donationForm =
    document.getElementById("donationForm");

const showDonationForm =
    document.getElementById("showDonationForm");

const cancelDonation =
    document.getElementById("cancelDonation");

const donationFormSection =
    document.getElementById("donationFormSection");


/* SHOW DONATION FORM */

if (showDonationForm) {

    showDonationForm.addEventListener(
        "click",
        function () {

            donationFormSection.classList.add("active");

            donationFormSection.scrollIntoView({
                behavior: "smooth"
            });

        }
    );

}


/* CANCEL DONATION */

if (cancelDonation) {

    cancelDonation.addEventListener(
        "click",
        function () {

            donationForm.reset();

            donationFormSection.classList.remove(
                "active"
            );

        }
    );

}


/* CREATE DONATION */

if (donationForm) {

    donationForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            const storedUser =
                localStorage.getItem(
                    "foodshareUser"
                );


            if (!storedUser) {

                alert(
                    "Please login again."
                );

                window.location.href =
                    "login.html";

                return;

            }


            const user =
                JSON.parse(storedUser);


            const foodName =
                document.getElementById(
                    "foodName"
                ).value.trim();


            const quantity =
                document.getElementById(
                    "quantity"
                ).value;


            const foodType =
                document.getElementById(
                    "foodType"
                ).value;


            const preparedTime =
                document.getElementById(
                    "preparedTime"
                ).value;


            const availableUntil =
                document.getElementById(
                    "availableUntil"
                ).value;


            const location =
                document.getElementById(
                    "location"
                ).value.trim();


            const notes =
                document.getElementById(
                    "donationNotes"
                ).value.trim();


            try {

                const response =
                    await fetch(
                        `${API_URL}/donations`,
                        {

                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body: JSON.stringify({

                                donorId: user.id,

                                foodName,

                                quantity,

                                foodType,

                                preparedTime,

                                availableUntil,

                                location,

                                notes

                            })

                        }
                    );


                const result =
                    await response.json();


                if (!response.ok) {

                    alert(
                        result.message ||
                        "Donation could not be created."
                    );

                    return;

                }


                alert(
                    "Food donation created successfully!"
                );


                donationForm.reset();

                donationFormSection.classList.remove(
                    "active"
                );


                loadDonations();


            } catch (error) {

                console.error(error);

                alert(
                    "Unable to connect to the FoodShare server."
                );

            }

        }
    );

}


/* =========================================
   LOAD DONATIONS
   ========================================= */

async function loadDonations() {

    const donationList =
        document.getElementById(
            "donationList"
        );


    if (!donationList) {
        return;
    }


    const storedUser =
        localStorage.getItem(
            "foodshareUser"
        );


    if (!storedUser) {
        return;
    }


    const user =
        JSON.parse(storedUser);


    try {

        const response =
            await fetch(
                `${API_URL}/donations?donorId=${user.id}`
            );


        const result =
            await response.json();


        if (!response.ok) {

            return;

        }


        const donations =
            result.donations || [];


        updateDonationStatistics(
            donations
        );


        if (donations.length === 0) {

            donationList.innerHTML = `

                <div class="empty-state">

                    <div>🍱</div>

                    <h3>
                        No donations yet
                    </h3>

                    <p>
                        Your food donations will appear here.
                    </p>

                </div>

            `;

            return;

        }


        donationList.innerHTML =
            donations.map(
                donation => `

                <div class="donation-item">

                    <div>

                        <h3>
                            ${escapeHTML(
                                donation.food_name
                            )}
                        </h3>

                        <p>
                            Quantity:
                            ${donation.quantity}
                            meals
                        </p>

                        <p>
                            Type:
                            ${escapeHTML(
                                donation.food_type
                            )}
                        </p>

                        <p>
                            Location:
                            ${escapeHTML(
                                donation.location
                            )}
                        </p>

                    </div>

                   <span class="status-badge">

    ${escapeHTML(
        donation.status
    )}

</span>

<span
    style="
        display:inline-block;
        margin-left:8px;
        padding:5px 10px;
        border-radius:15px;
        font-size:12px;
        font-weight:700;
        text-transform:uppercase;

        ${
            String(
                donation.moderation_status || "normal"
            ).toLowerCase() === "flagged"

            ? `
                background:#fff3cd;
                color:#856404;
              `

            : String(
                donation.moderation_status || "normal"
              ).toLowerCase() === "removed"

            ? `
                background:#fee2e2;
                color:#991b1b;
              `

            : `
                background:#dcfce7;
                color:#166534;
              `
        }
    "
>
    ${
        String(
            donation.moderation_status || "normal"
        ).toLowerCase() === "flagged"

        ? "⚠ FLAGGED"

        : String(
            donation.moderation_status || "normal"
          ).toLowerCase() === "removed"

        ? "✕ REMOVED"

        : "✓ NORMAL"
    }
</span>

                </div>

            `
            )
            .join("");


    } catch (error) {

        console.error(
            "Unable to load donations:",
            error
        );

    }

}


/* =========================================
   UPDATE STATISTICS
   ========================================= */

function updateDonationStatistics(
    donations
) {

    const total =
        donations.length;


    const active =
        donations.filter(
            donation =>
                donation.status !== "completed"
        ).length;


    const completed =
        donations.filter(
            donation =>
                donation.status === "completed"
        ).length;


    const meals =
        donations.reduce(
            (sum, donation) =>
                sum + Number(
                    donation.quantity
                ),
            0
        );


    const totalElement =
        document.getElementById(
            "totalDonations"
        );


    const activeElement =
        document.getElementById(
            "activeDonations"
        );


    const completedElement =
        document.getElementById(
            "completedDonations"
        );


    const mealsElement =
        document.getElementById(
            "totalMeals"
        );


    if (totalElement) {
        totalElement.textContent = total;
    }


    if (activeElement) {
        activeElement.textContent = active;
    }


    if (completedElement) {
        completedElement.textContent =
            completed;
    }


    if (mealsElement) {
        mealsElement.textContent =
            meals;
    }

}


/* =========================================
   DASHBOARD USER NAME
   ========================================= */

function loadDonorInformation() {

    const storedUser =
        localStorage.getItem(
            "foodshareUser"
        );


    if (!storedUser) {
        return;
    }


    const user =
        JSON.parse(storedUser);


    const donorName =
        document.getElementById(
            "donorName"
        );


    const welcomeName =
        document.getElementById(
            "welcomeName"
        );


    if (donorName) {

        donorName.textContent =
            user.name;

    }


    if (welcomeName) {

        welcomeName.textContent =
            user.name;

    }

}


/* =========================================
   LOGOUT
   ========================================= */

const logoutBtn =
    document.getElementById(
        "logoutBtn"
    );


if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        function () {

            localStorage.removeItem(
                "foodshareUser"
            );

            window.location.href =
                "login.html";

        }
    );

}


/* =========================================
   SIMPLE HTML ESCAPE
   ========================================= */

function escapeHTML(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}


/* =========================================
   INITIALIZE DONOR DASHBOARD
   ========================================= */

if (
    document.getElementById(
        "donationList"
    )
) {

    loadDonorInformation();

    loadDonations();

}

/* =========================================
   NGO DASHBOARD
   ========================================= */

const ngoDonationList =
    document.getElementById(
        "ngoDonationList"
    );


let allNGODonations = [];


/* LOAD AVAILABLE DONATIONS */

async function loadNGODonations() {

    if (!ngoDonationList) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/ngo/donations`
            );


        const result =
            await response.json();


        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load donations."
            );

        }


        allNGODonations =
            result.donations || [];


        displayNGODonations(
            allNGODonations
        );


    } catch (error) {

        console.error(error);

        ngoDonationList.innerHTML = `

            <div class="empty-state">

                <div>⚠️</div>

                <h3>
                    Unable to load donations
                </h3>

                <p>
                    Please make sure the FoodShare
                    backend is running.
                </p>

            </div>

        `;

    }

}


/* DISPLAY DONATIONS */

function displayNGODonations(
    donations
) {

    const availableCount =
        document.getElementById(
            "availableCount"
        );


    if (availableCount) {

        availableCount.textContent =
            donations.length;

    }


    if (donations.length === 0) {

        ngoDonationList.innerHTML = `

            <div class="empty-state">

                <div>🍱</div>

                <h3>
                    No available donations
                </h3>

                <p>
                    New food donations will appear here
                    when donors create them.
                </p>

            </div>

        `;

        return;

    }


    ngoDonationList.innerHTML =
        donations.map(
            donation => `

            <div
                class="ngo-donation-card"
                data-food="${escapeHTML(
                    donation.food_name
                )}"
                data-type="${escapeHTML(
                    donation.food_type
                )}"
            >

                <div class="ngo-food-info">

                    <h3>
                        ${escapeHTML(
                            donation.food_name
                        )}
                    </h3>

                    <p>
                        Donated by:
                        <strong>
                            ${escapeHTML(
                                donation.donor_name
                            )}
                        </strong>
                    </p>

                    <div class="ngo-food-details">

                        <span class="food-detail">
                            🍽️
                            ${donation.quantity}
                            meals
                        </span>

                        <span class="food-detail">
                            ${escapeHTML(
                                donation.food_type
                            )}
                        </span>

                        <span class="food-detail">
                            📍
                            ${escapeHTML(
                                donation.location
                            )}
                        </span>

                    </div>

                </div>


                <button
                    class="request-btn"
                    onclick="requestDonation(
                        ${donation.id}
                    )"
                >
                    Request Donation
                </button>

            </div>

        `
        )
        .join("");

}


/* REQUEST DONATION */

async function requestDonation(donationId) {

    const storedUser =
        localStorage.getItem("foodshareUser");


    if (!storedUser) {

        alert("Please login as an NGO first.");

        window.location.href = "login.html";

        return;

    }


    const user = JSON.parse(storedUser);


    if (user.role !== "ngo") {

        alert(
            "Only NGO accounts can request donations."
        );

        return;

    }


    /*
       The NGO record has its own ID.
       We get it from the backend using the
       logged-in user's ID.
    */

    try {

        const ngoResponse =
            await fetch(
                `${API_URL}/ngo/profile?userId=${user.id}`
            );


        const ngoResult =
            await ngoResponse.json();


        if (!ngoResponse.ok) {

            alert(
                ngoResult.message ||
                "NGO profile not found."
            );

            return;

        }


        const ngoId =
            ngoResult.ngo.id;


        const response =
            await fetch(
                `${API_URL}/ngo/request`,
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        donationId:

                            donationId,

                        ngoId:

                            ngoId

                    })

                }
            );


        const result =
            await response.json();


        if (!response.ok) {

            alert(
                result.message ||
                "Unable to request donation."
            );

            return;

        }


        alert(
            "Donation request submitted successfully!"
        );


        /*
           Reload available donations
           after successful request.
        */

        loadNGODonations();


    } catch (error) {

        console.error(error);

        alert(
            "Unable to connect to the FoodShare server."
        );

    }

}


/* SEARCH */

const foodSearch =
    document.getElementById(
        "foodSearch"
    );


if (foodSearch) {

    foodSearch.addEventListener(
        "input",
        applyNGOFilters
    );

}


/* FOOD TYPE FILTER */

const foodFilter =
    document.getElementById(
        "foodFilter"
    );


if (foodFilter) {

    foodFilter.addEventListener(
        "change",
        applyNGOFilters
    );

}


/* APPLY FILTERS */

function applyNGOFilters() {

    const search =
        foodSearch
            ? foodSearch.value
                .trim()
                .toLowerCase()
            : "";


    const type =
        foodFilter
            ? foodFilter.value
                .toLowerCase()
            : "";


    const filtered =
        allNGODonations.filter(
            donation => {

                const foodName =
                    donation.food_name
                        .toLowerCase();


                const foodType =
                    donation.food_type
                        .toLowerCase();


                const matchesSearch =
                    foodName.includes(
                        search
                    );


                const matchesType =
                    !type ||
                    foodType === type;


                return (
                    matchesSearch &&
                    matchesType
                );

            }
        );


    displayNGODonations(
        filtered
    );

}


/* NGO NAME */

function loadNGOInformation() {

    const storedUser =
        localStorage.getItem(
            "foodshareUser"
        );


    if (!storedUser) {
        return;
    }


    const user =
        JSON.parse(storedUser);


    const ngoName =
        document.getElementById(
            "ngoName"
        );


    const ngoWelcomeName =
        document.getElementById(
            "ngoWelcomeName"
        );


    if (ngoName) {

        ngoName.textContent =
            user.organization ||
            user.name;

    }


    if (ngoWelcomeName) {

        ngoWelcomeName.textContent =
            user.organization ||
            user.name;

    }

}


/* NGO LOGOUT */

const ngoLogoutBtn =
    document.getElementById(
        "ngoLogoutBtn"
    );


if (ngoLogoutBtn) {

    ngoLogoutBtn.addEventListener(
        "click",
        function () {

            localStorage.removeItem(
                "foodshareUser"
            );

            window.location.href =
                "login.html";

        }
    );

}


/* INITIALIZE NGO */

if (ngoDonationList) {

    loadNGOInformation();

    loadNGODonations();

}

/* =========================================
   NGO MY REQUESTS
   ========================================= */

const ngoRequestList =
    document.getElementById("ngoRequestList");


async function loadNGORequests() {

    if (!ngoRequestList) {
        return;
    }

    const storedUser =
        localStorage.getItem("foodshareUser");

    if (!storedUser) {
        return;
    }

    const user =
        JSON.parse(storedUser);

    if (user.role !== "ngo") {
        return;
    }

    try {

        const response =
            await fetch(
                `${API_URL}/ngo/requests?userId=${user.id}`
            );

        const result =
            await response.json();

        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load requests."
            );

        }

        const requests =
            result.requests || [];


        /* =====================================
           UPDATE MY REQUESTS COUNT
           ===================================== */

        const requestCount =
            document.getElementById(
                "requestCount"
            );

        if (requestCount) {

            requestCount.textContent =
                requests.length;

        }


        /* =====================================
           UPDATE DISTRIBUTED COUNT
           ===================================== */

        const distributedCount =
            document.getElementById(
                "distributedCount"
            );

        if (distributedCount) {

            const distributed =
                requests.filter(
                    request =>
                        String(
                            request.request_status || ""
                        ).toLowerCase() ===
                        "distributed"
                ).length;

            distributedCount.textContent =
                distributed;

        }


        /* =====================================
           NO REQUESTS
           ===================================== */

        if (requests.length === 0) {

            ngoRequestList.innerHTML = `

                <div class="empty-state">

                    <div>📋</div>

                    <h3>
                        No requests yet
                    </h3>

                    <p>
                        Donations you request will
                        appear here.
                    </p>

                </div>

            `;

            return;

        }


        /* =====================================
           DISPLAY REQUESTS
           ===================================== */

        ngoRequestList.innerHTML =
            requests.map(
                request => `

                <div class="ngo-donation-card">

                    <div class="ngo-food-info">

                        <h3>
                            ${escapeHTML(
                                request.food_name
                            )}
                        </h3>

                        <p>
                            Donated by:
                            <strong>
                                ${escapeHTML(
                                    request.donor_name ||
                                    "N/A"
                                )}
                            </strong>
                        </p>

                        <div class="ngo-food-details">

                            <span class="food-detail">
                                🍽️
                                ${request.quantity}
                                meals
                            </span>

                            <span class="food-detail">
                                ${escapeHTML(
                                    request.food_type ||
                                    "N/A"
                                )}
                            </span>

                            <span class="food-detail">
                                📍
                                ${escapeHTML(
                                    request.location ||
                                    "N/A"
                                )}
                            </span>

                        </div>

                    </div>


                    <span class="requested-badge">

                        ${escapeHTML(
                            request.request_status ||
                            "requested"
                        )}

                    </span>

                </div>

            `
            )
            .join("");


    } catch (error) {

        console.error(
            "Load NGO requests error:",
            error
        );

        ngoRequestList.innerHTML = `

            <div class="empty-state">

                <div>⚠️</div>

                <h3>
                    Unable to load requests
                </h3>

                <p>
                    Please make sure the FoodShare
                    backend is running.
                </p>

            </div>

        `;

    }

}


/* =========================================
   INITIALIZE NGO REQUESTS
   ========================================= */

if (ngoRequestList) {

    loadNGORequests();

}
/* =========================================
   VOLUNTEER DASHBOARD
   ========================================= */

const pickupList =
    document.getElementById(
        "pickupList"
    );


async function loadVolunteerPickups() {

    if (!pickupList) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/volunteer/pickups`
            );


        const result =
            await response.json();


        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load pickups."
            );

        }


        const pickups =
            result.pickups || [];


        const availablePickupCount =
            document.getElementById(
                "availablePickupCount"
            );


        if (availablePickupCount) {

            availablePickupCount.textContent =
                pickups.length;

        }


        if (pickups.length === 0) {

            pickupList.innerHTML = `

                <div class="empty-state">

                    <div>🚚</div>

                    <h3>
                        No pickup requests available
                    </h3>

                    <p>
                        New NGO pickup requests will
                        appear here.
                    </p>

                </div>

            `;

            return;

        }


        pickupList.innerHTML =
            pickups.map(
                pickup => `

                <div class="pickup-card">

                    <div class="pickup-info">

                        <h3>
                            ${escapeHTML(
                                pickup.food_name
                            )}
                        </h3>

                        <p>
                            Donor:
                            <strong>
                                ${escapeHTML(
                                    pickup.donor_name
                                )}
                            </strong>
                        </p>

                        <p>
                            NGO:
                            <strong>
                                ${escapeHTML(
                                    pickup.ngo_name
                                )}
                            </strong>
                        </p>


                        <div class="pickup-details">

                            <span class="pickup-detail">
                                🍽️
                                ${pickup.quantity}
                                meals
                            </span>

                            <span class="pickup-detail">
                                ${escapeHTML(
                                    pickup.food_type
                                )}
                            </span>

                            <span class="pickup-detail">
                                📍 Pickup:
                                ${escapeHTML(
                                    pickup.location
                                )}
                            </span>

                            <span class="pickup-detail">
                                🏢 NGO:
                                ${escapeHTML(
                                    pickup.ngo_address
                                )}
                            </span>

                        </div>

                    </div>


                    <button
                        class="accept-pickup-btn"
                        onclick="acceptPickup(
                            ${pickup.request_id}
                        )"
                    >
                        Accept Pickup
                    </button>

                </div>

            `
            )
            .join("");

    } catch (error) {

        console.error(error);

        pickupList.innerHTML = `

            <div class="empty-state">

                <div>⚠️</div>

                <h3>
                    Unable to load pickup requests
                </h3>

                <p>
                    Please make sure the FoodShare
                    backend is running.
                </p>

            </div>

        `;

    }

}


/* =========================================
   VOLUNTEER INFORMATION
   ========================================= */

function loadVolunteerInformation() {

    const storedUser =
        localStorage.getItem(
            "foodshareUser"
        );


    if (!storedUser) {
        return;
    }


    const user =
        JSON.parse(storedUser);


    const volunteerName =
        document.getElementById(
            "volunteerName"
        );


    const welcomeName =
        document.getElementById(
            "volunteerWelcomeName"
        );


    if (volunteerName) {

        volunteerName.textContent =
            user.name;

    }


    if (welcomeName) {

        welcomeName.textContent =
            user.name;

    }

}


/* =========================================
   VOLUNTEER LOGOUT
   ========================================= */

const volunteerLogoutBtn =
    document.getElementById(
        "volunteerLogoutBtn"
    );


if (volunteerLogoutBtn) {

    volunteerLogoutBtn.addEventListener(
        "click",
        function () {

            localStorage.removeItem(
                "foodshareUser"
            );

            window.location.href =
                "login.html";

        }
    );

}


/* =========================================
   INITIALIZE VOLUNTEER DASHBOARD
   ========================================= */

if (pickupList) {

    loadVolunteerInformation();

    loadVolunteerPickups();

}



/* =========================================
   ACCEPT PICKUP
   ========================================= */

async function acceptPickup(requestId) {

    const storedUser =
        localStorage.getItem(
            "foodshareUser"
        );


    if (!storedUser) {

        alert(
            "Please login as a volunteer first."
        );

        window.location.href =
            "login.html";

        return;

    }


    const user =
        JSON.parse(storedUser);


    if (user.role !== "volunteer") {

        alert(
            "Only volunteer accounts can accept pickups."
        );

        return;

    }


    try {

        /*
           Find the volunteer's database ID
        */

        const profileResponse =
            await fetch(
                `${API_URL}/volunteer/profile?userId=${user.id}`
            );


        const profileResult =
            await profileResponse.json();


        if (!profileResponse.ok) {

            alert(
                profileResult.message ||
                "Volunteer profile not found."
            );

            return;

        }


        const volunteerId =
            profileResult.volunteer.id;


        /*
           Accept pickup
        */

        const response =
            await fetch(
                `${API_URL}/volunteer/accept`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        requestId,

                        volunteerId

                    })

                }
            );


        const result =
            await response.json();


        if (!response.ok) {

            alert(
                result.message ||
                "Unable to accept pickup."
            );

            return;

        }


        alert(
            "Pickup accepted successfully!"
        );


        loadVolunteerPickups();


    } catch (error) {

        console.error(error);

        alert(
            "Unable to connect to the FoodShare server."
        );

    }

}
/* =========================================
   MY VOLUNTEER PICKUPS
   ========================================= */

const myPickupList =
    document.getElementById("myPickupList");


async function loadMyVolunteerPickups() {

    const storedUser =
        localStorage.getItem("foodshareUser");

    if (!storedUser) {
        return;
    }

    const user =
        JSON.parse(storedUser);

    if (!myPickupList) {
        return;
    }

    try {

        const response =
            await fetch(
                `${API_URL}/volunteer/my-pickups?userId=${user.id}`
            );

        const data =
            await response.json();


        if (!data.success) {

            myPickupList.innerHTML = `
                <div class="empty-state">
                    <p>
                        Unable to load your pickup activities.
                    </p>
                </div>
            `;

            return;
        }


        const pickups =
            data.pickups || [];


        /* UPDATE MY PICKUP COUNT */

        const myPickupCount =
            document.getElementById(
                "myPickupCount"
            );

        if (myPickupCount) {
            myPickupCount.textContent =
                pickups.length;
        }
/* =====================================
   UPDATE COMPLETED & DELIVERY COUNTS
   ===================================== */

const completedPickupCount =
    document.getElementById(
        "completedPickupCount"
    );

const peopleHelpedCount =
    document.getElementById(
        "peopleHelpedCount"
    );


/* Count delivered/completed pickups */

const completedPickups =
    pickups.filter(
        pickup => {

            const status =
                String(
                    pickup.request_status || ""
                ).toLowerCase();

            return (
                status === "delivered" ||
                status === "distributed" ||
                status === "completed"
            );

        }
    ).length;


/* Update Completed */

if (completedPickupCount) {

    completedPickupCount.textContent =
        completedPickups;

}


/* Update Deliveries */

if (peopleHelpedCount) {

    peopleHelpedCount.textContent =
        completedPickups;

}

        /* NO PICKUPS */

        if (pickups.length === 0) {

            myPickupList.innerHTML = `
                <div class="empty-state">

                    <div>📦</div>

                    <h3>
                        No pickup activities yet
                    </h3>

                    <p>
                        Accepted pickup activities
                        will appear here.
                    </p>

                </div>
            `;

            return;
        }


        /* DISPLAY PICKUPS */

        myPickupList.innerHTML =
            pickups.map(
                pickup => {

                    let actionButton = "";


                    /* ACCEPTED → PICKED UP */

                    if (
                        pickup.request_status ===
                        "accepted"
                    ) {

                        actionButton = `
                            <button
                                class="btn-primary"
                                onclick="updatePickupStatus(
                                    ${pickup.request_id},
                                    'picked_up'
                                )"
                            >
                                Mark Picked Up
                            </button>
                        `;

                    }


                    /* PICKED UP → DELIVERED */

                    else if (
                        pickup.request_status ===
                        "picked_up"
                    ) {

                        actionButton = `
                            <button
                                class="btn-primary"
                                onclick="updatePickupStatus(
                                    ${pickup.request_id},
                                    'delivered'
                                )"
                            >
                                Mark Delivered
                            </button>
                        `;

                    }


                    /* DELIVERED */

                    else if (
                        pickup.request_status ===
                        "delivered"
                    ) {

                        actionButton = `
                            <span class="requested-badge">
                                DELIVERED
                            </span>
                        `;

                    }


                    return `

                        <div class="pickup-card">

                            <div class="pickup-info">

                                <h3>
                                    ${escapeHTML(
                                        pickup.food_name
                                    )}
                                </h3>


                                <p>
                                    Donor:
                                    <strong>
                                        ${escapeHTML(
                                            pickup.donor_name ||
                                            "N/A"
                                        )}
                                    </strong>
                                </p>


                                <p>
                                    NGO:
                                    <strong>
                                        ${escapeHTML(
                                            pickup.ngo_name ||
                                            "N/A"
                                        )}
                                    </strong>
                                </p>


                                <div class="pickup-details">

                                    <span class="pickup-detail">
                                        🍽️
                                        ${pickup.quantity}
                                        meals
                                    </span>


                                    <span class="pickup-detail">
                                        ${escapeHTML(
                                            pickup.food_type ||
                                            "N/A"
                                        )}
                                    </span>


                                    <span class="pickup-detail">
                                        📍
                                        ${escapeHTML(
                                            pickup.location ||
                                            "N/A"
                                        )}
                                    </span>

                                </div>


                                <div class="pickup-status">

                                    <strong>
                                        Status:
                                    </strong>

                                    ${escapeHTML(
                                        pickup.request_status ||
                                        "N/A"
                                    )}

                                </div>


                                <div class="pickup-actions">

                                    ${actionButton}

                                </div>

                            </div>

                        </div>

                    `;

                }
            )
            .join("");


    } catch (error) {

        console.error(
            "Load my pickups error:",
            error
        );


        myPickupList.innerHTML = `
            <div class="empty-state">

                <div>⚠️</div>

                <h3>
                    Unable to load pickup activities
                </h3>

                <p>
                    Please make sure the
                    FoodShare backend is running.
                </p>

            </div>
        `;

    }

}


/* =========================================
   UPDATE PICKUP STATUS
   ========================================= */

async function updatePickupStatus(
    requestId,
    status
) {

    const storedUser =
        localStorage.getItem(
            "foodshareUser"
        );


    if (!storedUser) {

        alert(
            "Please login again."
        );

        window.location.href =
            "login.html";

        return;

    }


    const user =
        JSON.parse(storedUser);


    if (user.role !== "volunteer") {

        alert(
            "Only volunteers can update pickup status."
        );

        return;

    }


    try {

        /* GET VOLUNTEER DATABASE ID */

        const profileResponse =
            await fetch(
                `${API_URL}/volunteer/profile?userId=${user.id}`
            );


        const profileData =
            await profileResponse.json();


        if (!profileResponse.ok) {

            alert(
                profileData.message ||
                "Volunteer profile not found."
            );

            return;

        }


        const volunteerId =
            profileData.volunteer.id;


        /* UPDATE STATUS */

        const response =
            await fetch(
                `${API_URL}/volunteer/update-status`,
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        requestId:
                            requestId,

                        volunteerId:
                            volunteerId,

                        status:
                            status

                    })

                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            alert(
                data.message ||
                "Unable to update pickup status."
            );

            return;

        }


        if (!data.success) {

            alert(
                data.message ||
                "Unable to update pickup status."
            );

            return;

        }


        /* SUCCESS MESSAGE */

        if (status === "picked_up") {

            alert(
                "Pickup marked as picked up successfully!"
            );

        }

        else if (status === "delivered") {

            alert(
                "Donation marked as delivered successfully!"
            );

        }


        /* REFRESH DATA */

        loadMyVolunteerPickups();

        loadVolunteerPickups();


    } catch (error) {

        console.error(
            "Update pickup status error:",
            error
        );


        alert(
            "Unable to connect to the FoodShare server."
        );

    }

}


/* =========================================
   INITIALIZE VOLUNTEER DASHBOARD
   ========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        if (pickupList) {

            loadVolunteerInformation();

            loadVolunteerPickups();

        }


        if (myPickupList) {

            loadMyVolunteerPickups();

        }

    }
);

/* =========================================
   NGO DISTRIBUTION MANAGEMENT
   ========================================= */

const distributionList =
    document.getElementById("distributionList");


/* =========================================
   LOAD DELIVERED DONATIONS
   ========================================= */

async function loadNGODistributions() {

    if (!distributionList) {
        return;
    }

    const storedUser =
        localStorage.getItem("foodshareUser");


    if (!storedUser) {

        distributionList.innerHTML = `
            <div class="empty-state">

                <h3>Please login again.</h3>

            </div>
        `;

        return;
    }


    const user =
        JSON.parse(storedUser);


    if (user.role !== "ngo") {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/ngo/delivered?userId=${user.id}`
            );


        const result =
            await response.json();


        if (!response.ok) {

            throw new Error(
                result.message ||
                "Unable to load delivered donations."
            );

        }


        const donations =
            result.donations || [];


        /* NO DELIVERED DONATIONS */

        if (donations.length === 0) {

            distributionList.innerHTML = `
                <div class="empty-state">

                    <div>📦</div>

                    <h3>
                        No delivered donations
                    </h3>

                    <p>
                        Donations delivered to your NGO
                        will appear here.
                    </p>

                </div>
            `;

            return;

        }


        /* DISPLAY DELIVERED DONATIONS */

        distributionList.innerHTML =
            donations.map(
                donation => `

                <div class="ngo-donation-card distribution-card">

                    <div class="ngo-food-info">

                        <h3>
                            ${escapeHTML(
                                donation.food_name
                            )}
                        </h3>


                        <p>
                            Donor:
                            <strong>
                                ${escapeHTML(
                                    donation.donor_name ||
                                    "N/A"
                                )}
                            </strong>
                        </p>


                        <div class="ngo-food-details">

                            <span class="food-detail">

                                🍽️
                                ${donation.quantity}
                                meals

                            </span>


                            <span class="food-detail">

                                ${escapeHTML(
                                    donation.food_type ||
                                    "N/A"
                                )}

                            </span>


                            <span class="food-detail">

                                📍
                                ${escapeHTML(
                                    donation.location ||
                                    "N/A"
                                )}

                            </span>

                        </div>

                    </div>


                    <!-- DISTRIBUTION FORM -->

                    <div class="distribution-form">

                        <label>
                            Quantity Distributed
                        </label>


                        <input
                            type="number"
                            id="quantity-${donation.request_id}"
                            min="1"
                            max="${donation.quantity}"
                            value="${donation.quantity}"
                            placeholder="Enter quantity"
                        >


                        <label>
                            Number of Beneficiaries
                        </label>


                        <input
                            type="number"
                            id="beneficiaries-${donation.request_id}"
                            min="1"
                            placeholder="Enter beneficiaries"
                        >


                        <label>
                            Distribution Date
                        </label>


                        <input
                            type="date"
                            id="date-${donation.request_id}"
                        >


                        <button
                            class="request-btn distribution-btn"
                            onclick="markAsDistributed(
                                ${donation.request_id}
                            )"
                        >

                            ✓ Mark as Distributed

                        </button>

                    </div>

                </div>

            `
            )
            .join("");


    } catch (error) {

        console.error(
            "Load distribution error:",
            error
        );


        distributionList.innerHTML = `

            <div class="empty-state">

                <div>⚠️</div>

                <h3>
                    Unable to load delivered donations
                </h3>

                <p>
                    Please make sure the FoodShare
                    backend is running.
                </p>

            </div>

        `;

    }

}


/* =========================================
   MARK DONATION AS DISTRIBUTED
   ========================================= */

async function markAsDistributed(
    requestId
) {

    const storedUser =
        localStorage.getItem(
            "foodshareUser"
        );


    if (!storedUser) {

        alert(
            "Please login again."
        );

        window.location.href =
            "login.html";

        return;

    }


    const user =
        JSON.parse(storedUser);


    /* CHECK NGO ROLE */

    if (user.role !== "ngo") {

        alert(
            "Only NGO accounts can record distribution."
        );

        return;

    }


    /* GET FORM VALUES */

    const quantityInput =
        document.getElementById(
            `quantity-${requestId}`
        );


    const beneficiariesInput =
        document.getElementById(
            `beneficiaries-${requestId}`
        );


    const dateInput =
        document.getElementById(
            `date-${requestId}`
        );


    if (
        !quantityInput ||
        !beneficiariesInput ||
        !dateInput
    ) {

        alert(
            "Distribution form could not be found."
        );

        return;

    }


    const quantity =
        Number(
            quantityInput.value
        );


    const beneficiaries =
        Number(
            beneficiariesInput.value
        );


    const distributionDate =
        dateInput.value;


    /* VALIDATION */

    if (
        !quantity ||
        quantity <= 0
    ) {

        alert(
            "Please enter the quantity distributed."
        );

        return;

    }


    if (
        !beneficiaries ||
        beneficiaries <= 0
    ) {

        alert(
            "Please enter the number of beneficiaries."
        );

        return;

    }


    if (!distributionDate) {

        alert(
            "Please select the distribution date."
        );

        return;

    }


    try {

        /* =====================================
           GET NGO DATABASE ID
           ===================================== */

        const profileResponse =
            await fetch(
                `${API_URL}/ngo/profile?userId=${user.id}`
            );


        const profileResult =
            await profileResponse.json();


        if (!profileResponse.ok) {

            alert(
                profileResult.message ||
                "NGO profile not found."
            );

            return;

        }


        const ngoId =
            profileResult.ngo.id;


        /* =====================================
           RECORD DISTRIBUTION
           ===================================== */

        const response =
            await fetch(
                `${API_URL}/ngo/distribute`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body: JSON.stringify({

                        /*
                         IMPORTANT:
                         Backend expects requestId
                        */

                        requestId:
                            requestId,


                        ngoId:
                            ngoId,


                        quantityDistributed:
                            quantity,


                        beneficiaryCount:
                            beneficiaries,


                        /*
                         Backend expects distributedAt
                        */

                        distributedAt:
                            distributionDate

                    })

                }
            );


        const result =
            await response.json();


        /* SERVER ERROR */

        if (!response.ok) {

            alert(
                result.message ||
                "Unable to record distribution."
            );

            return;

        }


        /* SUCCESS */

        alert(
            "Donation distributed successfully! Status is now Completed."
        );


        /* =====================================
           REFRESH DISTRIBUTION SECTION
           ===================================== */

        loadNGODistributions();


        /* =====================================
           REFRESH NGO REQUESTS
           ===================================== */

        if (
            typeof loadNGORequests ===
            "function"
        ) {

            loadNGORequests();

        }


    } catch (error) {

        console.error(
            "Distribution error:",
            error
        );


        alert(
            "Unable to connect to the FoodShare server."
        );

    }

}


/* =========================================
   INITIALIZE DISTRIBUTION
   ========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        if (distributionList) {

            loadNGODistributions();

        }

    }
);



/* =========================================
   HOMEPAGE IMPACT STATISTICS
   ========================================= */

async function loadImpactStatistics() {

    const donationsElement =
        document.getElementById(
            "impactDonations"
        );

    const mealsElement =
        document.getElementById(
            "impactMeals"
        );

    const completedElement =
        document.getElementById(
            "impactCompleted"
        );

    const beneficiariesElement =
        document.getElementById(
            "impactBeneficiaries"
        );


    /* Only run on homepage */

    if (
        !donationsElement &&
        !mealsElement &&
        !completedElement &&
        !beneficiariesElement
    ) {

        return;

    }


    try {

        const response =
            await fetch(
                `${API_URL}/impact`
            );


        const result =
            await response.json();


        if (!response.ok || !result.success) {

            throw new Error(
                result.message ||
                "Unable to load impact statistics."
            );

        }


        /* TOTAL DONATIONS */

        if (donationsElement) {

            donationsElement.textContent =
                result.totalDonations;

        }


        /* TOTAL MEALS */

        if (mealsElement) {

            mealsElement.textContent =
                result.totalMeals;

        }


        /* COMPLETED PICKUPS */

        if (completedElement) {

            completedElement.textContent =
                result.completedPickups;

        }


        /* BENEFICIARIES */

        if (beneficiariesElement) {

            beneficiariesElement.textContent =
                result.beneficiariesReached;

        }


    } catch (error) {

        console.error(
            "Impact statistics error:",
            error
        );

    }

}


/* INITIALIZE IMPACT */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        loadImpactStatistics();

    }
);








/* =========================================
   ADMIN DASHBOARD
   ========================================= */

const adminUserList =
    document.getElementById("adminUserList");

const adminDonationList =
    document.getElementById("adminDonationList");

const adminPickupList =
    document.getElementById("adminPickupList");


/* =========================================
   LOAD ADMIN STATISTICS
   ========================================= */

async function loadAdminStatistics() {

    try {

        const response =
            await fetch(
                `${API_URL}/admin/stats`
            );


        const result =
            await response.json();


        if (!response.ok || !result.success) {

            throw new Error(
                result.message ||
                "Unable to load statistics."
            );

        }


        const stats =
            result.stats;


        /* TOTAL USERS */

        const totalUsers =
            document.getElementById(
                "totalUsers"
            );

        if (totalUsers) {
            totalUsers.textContent =
                stats.totalUsers;
        }


        /* TOTAL DONATIONS */

        const totalDonations =
            document.getElementById(
                "totalDonations"
            );

        if (totalDonations) {
            totalDonations.textContent =
                stats.totalDonations;
        }


        /* TOTAL PICKUPS */

        const totalPickups =
            document.getElementById(
                "totalPickups"
            );

        if (totalPickups) {
            totalPickups.textContent =
                stats.totalPickups;
        }


        /* COMPLETED */

        const completedDonations =
            document.getElementById(
                "completedDonations"
            );

        if (completedDonations) {
            completedDonations.textContent =
                stats.completedDonations;
        }


        /* MEALS */

        const totalMeals =
            document.getElementById(
                "totalMeals"
            );

        if (totalMeals) {
            totalMeals.textContent =
                stats.totalMeals;
        }


        /* NGOS */

        const totalNGOs =
            document.getElementById(
                "totalNGOs"
            );

        if (totalNGOs) {
            totalNGOs.textContent =
                stats.totalNGOs;
        }


        /* VOLUNTEERS */

        const totalVolunteers =
            document.getElementById(
                "totalVolunteers"
            );

        if (totalVolunteers) {
            totalVolunteers.textContent =
                stats.totalVolunteers;
        }


        /* BENEFICIARIES */

        const totalBeneficiaries =
            document.getElementById(
                "totalBeneficiaries"
            );

        if (totalBeneficiaries) {
            totalBeneficiaries.textContent =
                stats.totalBeneficiaries;
        }


        /* SYSTEM ACTIVITY */

        const adminActivity =
            document.getElementById(
                "adminActivity"
            );


        if (adminActivity) {

            adminActivity.innerHTML = `

                <div class="admin-overview-grid">

                    <div class="admin-overview-item">

                        <strong>
                            ${stats.totalDonations}
                        </strong>

                        <span>
                            Food donations registered
                        </span>

                    </div>


                    <div class="admin-overview-item">

                        <strong>
                            ${stats.totalPickups}
                        </strong>

                        <span>
                            Pickup requests created
                        </span>

                    </div>


                    <div class="admin-overview-item">

                        <strong>
                            ${stats.totalMeals}
                        </strong>

                        <span>
                            Meals recorded
                        </span>

                    </div>


                    <div class="admin-overview-item">

                        <strong>
                            ${stats.totalBeneficiaries}
                        </strong>

                        <span>
                            Beneficiaries reached
                        </span>

                    </div>

                </div>

            `;

        }


    } catch (error) {

        console.error(
            "Admin statistics error:",
            error
        );

    }

}


/* =========================================
   LOAD ADMIN USERS
   ========================================= */

async function loadAdminUsers() {

    if (!adminUserList) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/admin/users`
            );


        const result =
            await response.json();


        if (!response.ok || !result.success) {

            throw new Error(
                result.message ||
                "Unable to load users."
            );

        }


        const users =
            result.users || [];


        displayAdminUsers(users);


    } catch (error) {

        console.error(
            "Admin users error:",
            error
        );


        adminUserList.innerHTML = `

            <div class="empty-state">

                <div>⚠️</div>

                <h3>
                    Unable to load users
                </h3>

                <p>
                    Please make sure the backend
                    is running.
                </p>

            </div>

        `;

    }

}


/* =========================================
   DISPLAY USERS
   ========================================= */
function displayAdminUsers(users) {

    if (users.length === 0) {

        adminUserList.innerHTML = `

            <div class="empty-state">

                <div>👥</div>

                <h3>
                    No registered users
                </h3>

                <p>
                    Users will appear here after registration.
                </p>

            </div>

        `;

        return;
    }


    adminUserList.innerHTML =
        users.map(user => {

            const verificationStatus =
                String(
                    user.verification_status ||
                    "pending"
                ).toLowerCase();


            const accountStatus =
                String(
                    user.account_status ||
                    "active"
                ).toLowerCase();


            let verificationBackground =
                "#fff3cd";

            let verificationColor =
                "#856404";

            let verificationLabel =
                "⏳ PENDING";


            if (verificationStatus === "verified") {

                verificationBackground =
                    "#dcfce7";

                verificationColor =
                    "#166534";

                verificationLabel =
                    "✓ VERIFIED";

            } else if (
                verificationStatus === "rejected"
            ) {

                verificationBackground =
                    "#fee2e2";

                verificationColor =
                    "#991b1b";

                verificationLabel =
                    "✕ REJECTED";
            }


            const isAdmin =
                String(user.role).toLowerCase() === "admin";


            return `

                <div class="admin-user-card">

                    <div class="admin-user-info">

                        <h3>
                            ${escapeHTML(
                                user.name
                            )}
                        </h3>

                        <p>
                            ${escapeHTML(
                                user.email
                            )}
                        </p>

                        <p>
                            📞
                            ${escapeHTML(
                                user.phone || "N/A"
                            )}
                        </p>

                    </div>


                    <div class="admin-user-meta">

                        <span class="admin-role-badge">

                            ${escapeHTML(
                                user.role
                            )}

                        </span>


                        <span
                            style="
                                display:inline-block;
                                padding:5px 10px;
                                border-radius:20px;
                                font-size:12px;
                                font-weight:700;
                                text-transform:uppercase;
                                margin-top:6px;
                                background:${verificationBackground};
                                color:${verificationColor};
                            "
                        >
                            ${verificationLabel}
                        </span>


                        ${
                            isAdmin
                                ? `
                                    <span
                                        style="
                                            display:inline-block;
                                            padding:5px 10px;
                                            border-radius:20px;
                                            font-size:12px;
                                            font-weight:700;
                                            text-transform:uppercase;
                                            margin-top:6px;
                                            background:#e5e7eb;
                                            color:#374151;
                                        "
                                    >
                                        🔒 ADMIN
                                    </span>
                                `
                                : `
                                    <span
                                        style="
                                            display:inline-block;
                                            padding:5px 10px;
                                            border-radius:20px;
                                            font-size:12px;
                                            font-weight:700;
                                            text-transform:uppercase;
                                            margin-top:6px;
                                            background:${
                                                accountStatus === "active"
                                                    ? "#dcfce7"
                                                    : "#fee2e2"
                                            };
                                            color:${
                                                accountStatus === "active"
                                                    ? "#166534"
                                                    : "#991b1b"
                                            };
                                        "
                                    >
                                        ${
                                            accountStatus === "active"
                                                ? "● ACTIVE"
                                                : "● INACTIVE"
                                        }
                                    </span>


                                    <div
                                        style="
                                            margin-top:10px;
                                            display:flex;
                                            gap:8px;
                                            flex-wrap:wrap;
                                        "
                                    >

                                        ${
                                            accountStatus === "active"
                                                ? `
                                                    <button
                                                        type="button"
                                                        onclick="toggleAdminAccountStatus(
                                                            ${Number(user.id)},
                                                            'inactive'
                                                        )"
                                                        style="
                                                            background:#dc2626;
                                                            color:white;
                                                            border:none;
                                                            padding:8px 12px;
                                                            border-radius:7px;
                                                            cursor:pointer;
                                                            font-weight:600;
                                                        "
                                                    >
                                                        Deactivate
                                                    </button>
                                                `
                                                : `
                                                    <button
                                                        type="button"
                                                        onclick="toggleAdminAccountStatus(
                                                            ${Number(user.id)},
                                                            'active'
                                                        )"
                                                        style="
                                                            background:#16a34a;
                                                            color:white;
                                                            border:none;
                                                            padding:8px 12px;
                                                            border-radius:7px;
                                                            cursor:pointer;
                                                            font-weight:600;
                                                        "
                                                    >
                                                        Activate
                                                    </button>
                                                `
                                        }

                                    </div>
                                `
                        }

                    </div>

                </div>

            `;

        })
        .join("");

}
/* =========================================
   ADMIN ACCOUNT STATUS TOGGLE
   ========================================= */

async function toggleAdminAccountStatus(
    userId,
    accountStatus
) {

    const action =
        accountStatus === "active"
            ? "activate"
            : "deactivate";


    const confirmed = confirm(
        `Are you sure you want to ${action} this user account?`
    );


    if (!confirmed) {
        return;
    }


    try {

        const response = await fetch(
            `${API_URL}/admin/account-status`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    userId: userId,
                    accountStatus: accountStatus
                })
            }
        );


        const result =
            await response.json();


        if (!response.ok || !result.success) {

            alert(
                result.message ||
                "Failed to update account status."
            );

            return;
        }


        alert(result.message);


        await loadAdminUsersWithFilter();


    } catch (error) {

        console.error(
            "Account status error:",
            error
        );


        alert(
            "Unable to update account status."
        );
    }
}
/* =========================================
   USER SEARCH
   ========================================= */

const adminUserSearch =
    document.getElementById(
        "adminUserSearch"
    );


const adminRoleFilter =
    document.getElementById(
        "adminRoleFilter"
    );

const adminAccountStatusFilter =
    document.getElementById(
        "adminAccountStatusFilter"
    );


let allAdminUsers = [];


async function loadAdminUsersWithFilter() {

    try {

        const response =
            await fetch(
                `${API_URL}/admin/users`
            );


        const result =
            await response.json();


        if (!response.ok || !result.success) {
            return;
        }


        allAdminUsers =
            result.users || [];


        applyAdminUserFilters();


    } catch (error) {

        console.error(error);

    }

}


function applyAdminUserFilters() {

    const search =
        adminUserSearch
            ? adminUserSearch.value
                .trim()
                .toLowerCase()
            : "";


    const role =
        adminRoleFilter
            ? adminRoleFilter.value
                .toLowerCase()
            : "";
    
    const accountStatus =
    adminAccountStatusFilter
        ? adminAccountStatusFilter.value
            .toLowerCase()
        : "";


    const filtered =
        allAdminUsers.filter(
            user => {

                const name =
                    String(
                        user.name || ""
                    ).toLowerCase();


                const email =
                    String(
                        user.email || ""
                    ).toLowerCase();


                const userRole =
                    String(
                        user.role || ""
                    ).toLowerCase();


                const matchesSearch =
                    name.includes(search) ||
                    email.includes(search);


                const matchesRole =
                    !role ||
                    userRole === role;

                const userAccountStatus =
    String(
        user.account_status ||
        "active"
    ).toLowerCase();

const matchesAccountStatus =
    !accountStatus ||
    userAccountStatus === accountStatus;


                return (
                    matchesSearch &&
                    matchesRole &&
                    matchesAccountStatus
                );

            }
        );


    displayAdminUsers(filtered);

}


if (adminUserSearch) {

    adminUserSearch.addEventListener(
        "input",
        applyAdminUserFilters
    );

}


if (adminRoleFilter) {

    adminRoleFilter.addEventListener(
        "change",
        applyAdminUserFilters
    );


}
if (adminAccountStatusFilter) {

    adminAccountStatusFilter.addEventListener(
        "change",
        applyAdminUserFilters
    );

}


/* =========================================
   LOAD ADMIN DONATIONS
   ========================================= */

async function loadAdminDonations() {

    if (!adminDonationList) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/admin/donations`
            );


        const result =
            await response.json();


        if (!response.ok || !result.success) {

            throw new Error(
                result.message ||
                "Unable to load donations."
            );

        }


        const donations =
            result.donations || [];


        if (donations.length === 0) {

            adminDonationList.innerHTML = `

                <div class="empty-state">

                    <div>🍱</div>

                    <h3>
                        No donations yet
                    </h3>

                    <p>
                        Food donations will appear here.
                    </p>

                </div>

            `;

            return;

        }


        adminDonationList.innerHTML =
            donations.map(
                donation => `

                <div class="donation-item">

                    <div>

                        <h3>
                            ${escapeHTML(
                                donation.food_name
                            )}
                        </h3>

                        <p>
                            Donor:
                            <strong>
                                ${escapeHTML(
                                    donation.donor_name ||
                                    "N/A"
                                )}
                            </strong>
                        </p>

                        <p>
                            🍽️
                            ${donation.quantity}
                            meals
                        </p>

                        <p>
                            📍
                            ${escapeHTML(
                                donation.location ||
                                "N/A"
                            )}
                        </p>

                    </div>

<div
    style="
        display:flex;
        flex-direction:column;
        align-items:flex-end;
        gap:8px;
    "
>

    <span
        style="
            display:inline-block;
            padding:5px 10px;
            border-radius:20px;
            font-size:12px;
            font-weight:700;
            text-transform:uppercase;

            ${
                String(
                    donation.moderation_status ||
                    "normal"
                ).toLowerCase() === "flagged"

                ? `
                    background:#fff3cd;
                    color:#856404;
                `

                : String(
                    donation.moderation_status ||
                    "normal"
                ).toLowerCase() === "removed"

                ? `
                    background:#fee2e2;
                    color:#991b1b;
                `

                : `
                    background:#dcfce7;
                    color:#166534;
                `
            }
        "
    >

        ${
            String(
                donation.moderation_status ||
                "normal"
            ).toLowerCase() === "flagged"

            ? "⚠ FLAGGED"

            : String(
                donation.moderation_status ||
                "normal"
            ).toLowerCase() === "removed"

            ? "✕ REMOVED"

            : "✓ NORMAL"
        }

    </span>


    <div
        style="
            display:flex;
            gap:5px;
            flex-wrap:wrap;
            justify-content:flex-end;
        "
    >

        <button
            type="button"
            onclick="moderateDonation(
                ${Number(donation.id)},
                'normal'
            )"
            style="
                background:#16a34a;
                color:white;
                border:none;
                padding:6px 9px;
                border-radius:6px;
                cursor:pointer;
                font-size:12px;
                font-weight:600;
            "
        >
            ✓ Normal
        </button>


        <button
            type="button"
            onclick="moderateDonation(
                ${Number(donation.id)},
                'flagged'
            )"
            style="
                background:#d97706;
                color:white;
                border:none;
                padding:6px 9px;
                border-radius:6px;
                cursor:pointer;
                font-size:12px;
                font-weight:600;
            "
        >
            ⚠ Flag
        </button>


        <button
            type="button"
            onclick="moderateDonation(
                ${Number(donation.id)},
                'removed'
            )"
            style="
                background:#dc2626;
                color:white;
                border:none;
                padding:6px 9px;
                border-radius:6px;
                cursor:pointer;
                font-size:12px;
                font-weight:600;
            "
        >
            ✕ Remove
        </button>

    </div>

</div>

                </div>

            `
            )
            .join("");


    } catch (error) {

        console.error(
            "Admin donations error:",
            error
        );

    }

}

/* =========================================
   MODERATE DONATION
   ========================================= */

async function moderateDonation(
    donationId,
    moderationStatus
) {

    const statusNames = {
        normal: "Normal",
        flagged: "Flagged",
        removed: "Removed"
    };

    const confirmed = confirm(
        `Are you sure you want to mark this donation as ${statusNames[moderationStatus]}?`
    );

    if (!confirmed) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/admin/donation-moderation`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        donationId:
                            Number(donationId),

                        moderationStatus:
                            moderationStatus

                    })
                }
            );


        const result =
            await response.json();


        if (
            !response.ok ||
            !result.success
        ) {

            alert(
                result.message ||
                "Unable to update donation moderation."
            );

            return;

        }


        alert(
            result.message ||
            "Donation moderation updated successfully."
        );


        /* Refresh donation list */

        loadAdminDonations();


    } catch (error) {

        console.error(
            "Donation moderation error:",
            error
        );


        alert(
            "Unable to connect to the FoodShare server."
        );

    }

}

/* =========================================
   LOAD ADMIN PICKUPS
   ========================================= */

async function loadAdminPickups() {

    if (!adminPickupList) {
        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/admin/pickups`
            );


        const result =
            await response.json();


        if (!response.ok || !result.success) {

            throw new Error(
                result.message ||
                "Unable to load pickups."
            );

        }


        const pickups =
            result.pickups || [];


        if (pickups.length === 0) {

            adminPickupList.innerHTML = `

                <div class="empty-state">

                    <div>🚚</div>

                    <h3>
                        No pickup requests
                    </h3>

                    <p>
                        Pickup requests will appear here.
                    </p>

                    <button
                        type="button"
                        onclick="loadAdminPickups()"
                        style="
                            margin-top:15px;
                            background:#176b45;
                            color:white;
                            border:none;
                            padding:10px 16px;
                            border-radius:8px;
                            cursor:pointer;
                            font-weight:600;
                        "
                    >
                        🔄 Refresh Pickups
                    </button>

                </div>

            `;

            return;

        }


        adminPickupList.innerHTML =
            pickups.map(
                pickup => `

                <div class="pickup-card">

                    <div class="pickup-info">

                        <h3>
                            ${escapeHTML(
                                pickup.food_name ||
                                "Food Donation"
                            )}
                        </h3>


                        <p>
                            Donor:
                            <strong>
                                ${escapeHTML(
                                    pickup.donor_name ||
                                    "N/A"
                                )}
                            </strong>
                        </p>


                        <p>
                            NGO:
                            <strong>
                                ${escapeHTML(
                                    pickup.ngo_name ||
                                    "N/A"
                                )}
                            </strong>
                        </p>


                        <p>
                            Volunteer:
                            <strong>
                                ${escapeHTML(
                                    pickup.volunteer_name ||
                                    "Not assigned"
                                )}
                            </strong>
                        </p>


                        <div class="pickup-details">

                            <span class="pickup-detail">
                                🍽️
                                ${pickup.quantity}
                                meals
                            </span>


                            <span class="pickup-detail">
                                📍
                                ${escapeHTML(
                                    pickup.location ||
                                    "N/A"
                                )}
                            </span>

                        </div>


                        <div
                            style="
                                margin-top:12px;
                                display:flex;
                                gap:8px;
                                flex-wrap:wrap;
                            "
                        >

                            <button
                                type="button"
                                onclick='viewAdminPickupDetails(
                                    ${JSON.stringify(pickup)}
                                )'
                                style="
                                    background:#176b45;
                                    color:white;
                                    border:none;
                                    padding:8px 13px;
                                    border-radius:7px;
                                    cursor:pointer;
                                    font-weight:600;
                                "
                            >
                                👁️ View Details
                            </button>


                            <button
                                type="button"
                                onclick="loadAdminPickups()"
                                style="
                                    background:#2563eb;
                                    color:white;
                                    border:none;
                                    padding:8px 13px;
                                    border-radius:7px;
                                    cursor:pointer;
                                    font-weight:600;
                                "
                            >
                                🔄 Refresh
                            </button>

                        </div>

                    </div>


                    <div style="
    display:flex;
    flex-direction:column;
    align-items:flex-end;
    gap:10px;
">

    <span class="requested-badge">
        ${escapeHTML(
            pickup.request_status ||
            "requested"
        )}
    </span>

    <div style="
        display:flex;
        gap:6px;
        flex-wrap:wrap;
        justify-content:flex-end;
    ">

        ${
    pickup.request_status === "requested"
        ? `
            <button
                type="button"
                onclick="updateAdminPickupStatus(
                    ${pickup.request_id},
                    'approved'
                )"
                style="
                    background:#176b45;
                    color:white;
                    border:none;
                    padding:7px 11px;
                    border-radius:7px;
                    cursor:pointer;
                    font-weight:600;
                "
            >
                ✓ Approve
            </button>

            <button
                type="button"
                onclick="updateAdminPickupStatus(
                    ${pickup.request_id},
                    'cancelled'
                )"
                style="
                    background:#b42318;
                    color:white;
                    border:none;
                    padding:7px 11px;
                    border-radius:7px;
                    cursor:pointer;
                    font-weight:600;
                "
            >
                ✕ Cancel
            </button>
        `
        : ""
}

    </div>

</div>

                </div>

            `
            )
            .join("");


    } catch (error) {

        console.error(
            "Admin pickups error:",
            error
        );


        adminPickupList.innerHTML = `

            <div class="empty-state">

                <div>⚠️</div>

                <h3>
                    Unable to load pickup requests
                </h3>

                <p>
                    Please make sure the FoodShare
                    backend is running.
                </p>

                <button
                    type="button"
                    onclick="loadAdminPickups()"
                    style="
                        margin-top:15px;
                        background:#176b45;
                        color:white;
                        border:none;
                        padding:10px 16px;
                        border-radius:8px;
                        cursor:pointer;
                        font-weight:600;
                    "
                >
                    🔄 Try Again
                </button>

            </div>

        `;

    }

}

/* =========================================
   VIEW ADMIN PICKUP DETAILS
   ========================================= */

function viewAdminPickupDetails(pickup) {

    // Remove old modal if already open
    const oldModal = document.getElementById("adminPickupDetailsModal");

    if (oldModal) {
        oldModal.remove();
    }

    const modal = document.createElement("div");

    modal.id = "adminPickupDetailsModal";

    modal.innerHTML = `
        <div
            style="
                position:fixed;
                inset:0;
                background:rgba(0,0,0,0.55);
                display:flex;
                align-items:center;
                justify-content:center;
                z-index:99999;
                padding:20px;
            "
            onclick="closeAdminPickupDetails(event)"
        >

            <div
                style="
                    background:white;
                    width:100%;
                    max-width:600px;
                    max-height:90vh;
                    overflow-y:auto;
                    border-radius:18px;
                    box-shadow:0 20px 60px rgba(0,0,0,0.25);
                    padding:28px;
                    position:relative;
                "
                onclick="event.stopPropagation()"
            >

                <!-- Header -->

                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        align-items:center;
                        margin-bottom:22px;
                        border-bottom:1px solid #eee;
                        padding-bottom:15px;
                    "
                >

                    <div>
                        <h2
                            style="
                                margin:0;
                                color:#176b45;
                                font-size:24px;
                            "
                        >
                            📦 Pickup Request Details
                        </h2>

                        <p
                            style="
                                margin:6px 0 0;
                                color:#777;
                                font-size:14px;
                            "
                        >
                            Complete pickup information
                        </p>
                    </div>

                    <button
                        type="button"
                        onclick="closeAdminPickupDetails()"
                        style="
                            border:none;
                            background:#f3f4f6;
                            width:38px;
                            height:38px;
                            border-radius:50%;
                            font-size:20px;
                            cursor:pointer;
                        "
                    >
                        ×
                    </button>

                </div>


                <!-- Pickup ID -->

                <div
                    style="
                        background:#f0fdf4;
                        border-left:4px solid #176b45;
                        padding:14px;
                        border-radius:8px;
                        margin-bottom:18px;
                    "
                >

                    <strong>🆔 Pickup ID:</strong>

                    ${escapeHTML(
                        String(
                            pickup.request_id ||
                            pickup.id ||
                            "N/A"
                        )
                    )}

                </div>


                <!-- Details -->

                <div
                    style="
                        display:grid;
                        grid-template-columns:1fr 1fr;
                        gap:14px;
                    "
                >

                    <div class="admin-detail-box">
                        <span>🍽️ Food</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.food_name || "N/A"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-detail-box">
                        <span>🥘 Food Type</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.food_type || "N/A"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-detail-box">
                        <span>🍴 Quantity</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.quantity || "N/A"
                                )
                            )}
                            meals
                        </strong>
                    </div>


                    <div class="admin-detail-box">
                        <span>📌 Status</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.request_status || "N/A"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-detail-box">
                        <span>👤 Donor</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.donor_name || "N/A"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-detail-box">
                        <span>🏢 NGO</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.ngo_name || "N/A"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-detail-box">
                        <span>🚶 Volunteer</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.volunteer_name ||
                                    "Not assigned"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-detail-box">
                        <span>📍 Pickup Location</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.location || "N/A"
                                )
                            )}
                        </strong>
                    </div>

                </div>


                <!-- Timeline -->

                <div
                    style="
                        margin-top:22px;
                        padding-top:20px;
                        border-top:1px solid #eee;
                    "
                >

                    <h3
                        style="
                            margin:0 0 15px;
                            color:#333;
                            font-size:18px;
                        "
                    >
                        🕒 Pickup Timeline
                    </h3>


                    <div class="admin-timeline-row">
                        <span>📨 Requested</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.requested_at || "N/A"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-timeline-row">
                        <span>🚚 Pickup</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.pickup_at || "N/A"
                                )
                            )}
                        </strong>
                    </div>


                    <div class="admin-timeline-row">
                        <span>📦 Delivery</span>
                        <strong>
                            ${escapeHTML(
                                String(
                                    pickup.delivery_at || "N/A"
                                )
                            )}
                        </strong>
                    </div>

                </div>


                <!-- Close -->

                <div
                    style="
                        text-align:right;
                        margin-top:24px;
                    "
                >

                    <button
                        type="button"
                        onclick="closeAdminPickupDetails()"
                        style="
                            background:#176b45;
                            color:white;
                            border:none;
                            padding:11px 24px;
                            border-radius:8px;
                            cursor:pointer;
                            font-weight:600;
                            font-size:15px;
                        "
                    >
                        Close
                    </button>

                </div>

            </div>

        </div>
    `;

    document.body.appendChild(modal);
}


/* =========================================
   CLOSE ADMIN PICKUP DETAILS
   ========================================= */

function closeAdminPickupDetails(event) {

    if (
        event &&
        event.target !== event.currentTarget
    ) {
        return;
    }

    const modal =
        document.getElementById(
            "adminPickupDetailsModal"
        );

    if (modal) {
        modal.remove();
    }
}


/* =========================================
   ADMIN LOGOUT
   ========================================= */

const adminLogoutBtn =
    document.getElementById(
        "adminLogoutBtn"
    );


if (adminLogoutBtn) {

    adminLogoutBtn.addEventListener(
        "click",
        function () {

            localStorage.removeItem(
                "foodshareUser"
            );

            window.location.href =
                "login.html";

        }
    );

}


/* =========================================
   INITIALIZE ADMIN DASHBOARD
   ========================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        if (
            document.getElementById(
                "totalUsers"
            )
        ) {

            loadAdminStatistics();

            loadAdminUsersWithFilter();

            loadAdminDonations();

            loadAdminPickups();

        }

    }
);



/* =========================================
   FEEDBACK & REPORTS BUTTON
   ========================================= */

function addFeedbackReportsButton() {
    const currentPage =
        window.location.pathname
            .split("/")
            .pop()
            .toLowerCase();

    const allowedPages = [
        "donor.html",
        "ngo.html",
        "volunteer.html",
        "admin.html",
        "admin-feedback.html"
    ];

    if (!allowedPages.includes(currentPage)) {
        return;
    }

    const user =
        JSON.parse(
            localStorage.getItem("foodshareUser")
        );

    if (!user) {
        return;
    }

    /* Only Donor, NGO and Volunteer */

    const allowedRoles = [
        "donor",
        "ngo",
        "volunteer"
    ];

    if (!allowedRoles.includes(user.role)) {
        return;
    }

    /* Prevent duplicate button */

    if (
        document.getElementById(
            "feedbackReportsButton"
        )
    ) {
        return;
    }

    const button =
        document.createElement("button");

    button.id =
        "feedbackReportsButton";

    button.type =
        "button";

    button.innerHTML =
        "⭐ Feedback & Reports";

    button.style.cssText = `
        background: #176b45;
        color: white;
        border: none;
        padding: 11px 18px;
        border-radius: 8px;
        cursor: pointer;
        font-size: 14px;
        font-weight: 600;
        margin: 10px 5px;
    `;

    button.addEventListener(
        "click",
        function () {

            window.location.href =
                "feedback.html";

        }
    );


    /* Try to place button near dashboard actions */

    const header =
        document.querySelector(
            "header"
        );

    if (header) {

        header.appendChild(button);

        return;

    }


    /* Try navigation */

    const nav =
        document.querySelector(
            "nav"
        );

    if (nav) {

        nav.appendChild(button);

        return;

    }


    /* Fallback */

    document.body.prepend(button);

}


/* Run after page loads */

document.addEventListener(
    "DOMContentLoaded",
    addFeedbackReportsButton
);



/* =========================================
   ADMIN NOTIFICATIONS
   ========================================= */

async function loadAdminNotifications() {

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/notifications"
        );

        const data = await response.json();

        if (!data.success) {
            return;
        }

        const notifications =
            data.notifications || [];

        const countElement =
            document.getElementById(
                "adminNotificationCount"
            );

        const listElement =
            document.getElementById(
                "adminNotificationList"
            );

        if (!countElement || !listElement) {
            return;
        }


        /* Notification count */

        if (notifications.length > 0) {

            countElement.textContent =
                notifications.length;

            countElement.style.display =
                "flex";

        } else {

            countElement.textContent = "0";

            countElement.style.display =
                "none";
        }


        /* Notification list */

        if (notifications.length === 0) {

            listElement.innerHTML = `
                <div
                    style="
                        padding:25px;
                        text-align:center;
                        color:#777;
                        font-size:14px;
                    "
                >
                    No new notifications.
                </div>
            `;

            return;
        }


        listElement.innerHTML =
            notifications.map(notification => `

                <div
                    style="
                        padding:14px 16px;
                        border-bottom:1px solid #edf1ee;
                    "
                >

                    <div
                        style="
                            font-weight:600;
                            color:#222;
                            margin-bottom:5px;
                        "
                    >
                        ${escapeHTML(
                            notification.title ||
                            "Notification"
                        )}
                    </div>

                    <div
                        style="
                            color:#666;
                            font-size:13px;
                            line-height:1.4;
                        "
                    >
                        ${escapeHTML(
                            notification.message ||
                            ""
                        )}
                    </div>

                    <div
                        style="
                            color:#999;
                            font-size:11px;
                            margin-top:7px;
                        "
                    >
                        ${escapeHTML(
                            notification.created_at ||
                            ""
                        )}
                    </div>

                </div>

            `).join("");

    } catch (error) {

        console.error(
            "Admin notifications error:",
            error
        );
    }
}


/* =========================================
   TOGGLE ADMIN NOTIFICATIONS
   ========================================= */

function toggleAdminNotifications() {

    const panel =
        document.getElementById(
            "adminNotificationPanel"
        );

    if (!panel) {
        return;
    }

    if (panel.style.display === "none") {

        panel.style.display = "block";

        loadAdminNotifications();

    } else {

        panel.style.display = "none";
    }
}


/* =========================================
   MARK ADMIN NOTIFICATIONS READ
   ========================================= */

async function markAdminNotificationsRead() {

    try {

        const response = await fetch(
            "http://localhost:3000/api/admin/notifications/read",
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/json"
                }
            }
        );

        const data =
            await response.json();

        if (data.success) {

            loadAdminNotifications();

        }

    } catch (error) {

        console.error(
            "Mark notifications read error:",
            error
        );
    }
}
document.addEventListener(
    "DOMContentLoaded",
    () => {

        if (
            document.getElementById(
                "adminNotificationCount"
            )
        ) {

            loadAdminNotifications();

        }

    }
);