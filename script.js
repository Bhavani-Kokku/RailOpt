
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.17.1/firebase-app.js";

import {
    getFirestore,
    collection,
    getDocs,
    addDoc,
    setDoc,
    serverTimestamp,
    updateDoc,
    doc
} from "https://www.gstatic.com/firebasejs/12.17.1/firebase-firestore.js";


// ==============================
// FIREBASE CONFIG
// ==============================

const firebaseConfig = {
    
    apiKey: "AIzaSyA1-hZCwepLypHkMKkPpfmEY0WnILzNUeE",
    authDomain: "railopt-588f6.firebaseapp.com",
    projectId: "railopt-588f6",
    storageBucket: "railopt-588f6.firebasestorage.app",
    messagingSenderId: "242334272245",
    appId: "1:242334272245:web:7271336b025dc16508d3bc"
};


// ==============================
// INITIALIZE FIREBASE
// ==============================

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
let currentAllocations = [];
console.log("🔥 Firebase connected!");

// ==============================
// LOADING STATE
// ==============================

document.getElementById("totalTrains").textContent = "...";
document.getElementById("totalPlatforms").textContent = "...";
document.getElementById("allocatedCount").textContent = "...";
document.getElementById("conflictCount").textContent = "...";

// ==============================
// LOAD TRAINS
// ==============================

async function loadTrains() {

    const trainSnapshot = await getDocs(
        collection(db, "trains")
    );

    const trains = [];

    trainSnapshot.forEach((doc) => {

        trains.push({
            id: doc.id,
            ...doc.data()
        });

    });

    console.log("🚆 Trains:", trains);

    displayTrains(trains);

    document.getElementById("totalTrains").textContent =
        trains.length;
}


// ==============================
// DISPLAY TRAINS
// ==============================
function displayTrains(trains) {

    const trainList =
        document.getElementById("trainList");

    trainList.innerHTML = "";

    trains.forEach((train) => {

        const trainCard =
            document.createElement("div");

        trainCard.className = "train-card";

        // Get current status from Firestore
        const status =
            train.status || "upcoming";

        trainCard.innerHTML = `
            <div>
                <h3>
                    🚆 ${train.trainNumber}
                    - ${train.trainName}
                </h3>

                <p>
                    Arrival: <strong>${train.arrivalTime}</strong>
                    &nbsp; → &nbsp;
                    Departure: <strong>${train.departureTime}</strong>
                </p>
            </div>

            <div>
                <select
                    class="train-status"
                    data-train-id="${train.id}"
                >

                    <option value="upcoming"
                        ${status === "upcoming" ? "selected" : ""}>
                        🟡 Upcoming
                    </option>

                    <option value="arrived"
                        ${status === "arrived" ? "selected" : ""}>
                        🔴 Arrived
                    </option>

                    <option value="delayed"
                        ${status === "delayed" ? "selected" : ""}>
                        🟠 Delayed
                    </option>

                    <option value="departed"
                        ${status === "departed" ? "selected" : ""}>
                        ⚪ Departed
                    </option>

                </select>
            </div>
        `;

        trainList.appendChild(trainCard);

    });

    // ==============================
    // STATUS CHANGE
    // ==============================

    document
        .querySelectorAll(".train-status")
        .forEach((select) => {

            select.addEventListener(
                "change",
                async function () {

                    const trainId =
                        this.dataset.trainId;

                    const newStatus =
                        this.value;

                    await updateTrainStatus(
                        trainId,
                        newStatus
                    );

                }
            );

        });

}
// ==============================
// UPDATE TRAIN STATUS
// ==============================

// ==============================
// UPDATE TRAIN STATUS
// ==============================

async function updateTrainStatus(trainId, newStatus) {

    try {

        console.log("🔄 Changing train:", trainId);
        console.log("➡️ New status:", newStatus);

        // Update train status
        await updateDoc(
            doc(db, "trains", trainId),
            {
                status: newStatus
            }
        );

        console.log("✅ Train status updated in Firebase");


        // ==========================================
        // IF TRAIN DEPARTED → RELEASE ALLOCATION
        // ==========================================

        if (newStatus === "departed") {

            const allocationSnapshot =
                await getDocs(
                    collection(db, "allocations")
                );

            for (const allocationDoc of allocationSnapshot.docs) {

                const allocation =
                    allocationDoc.data();

                if (
                    allocation.trainId === trainId &&
                    allocation.status === "allocated"
                ) {

                    console.log(
                        "🚉 Releasing Platform:",
                        allocation.platformNumber
                    );

                    await updateDoc(
                        doc(
                            db,
                            "allocations",
                            allocationDoc.id
                        ),
                        {
                            status: "departed",
                            departedAt: serverTimestamp()
                        }
                    );

                    console.log("✅ Allocation released");
                }
            }
        }


        // ==========================================
        // RELOAD EVERYTHING
        // ==========================================

        console.log("🔄 Refreshing dashboard...");

        await loadTrains();
        await loadAllocations();

        // loadAllocations() already calls loadPlatforms()
        // so platform status will refresh too.

        console.log("✅ Dashboard refreshed");

    }

    catch (error) {

        console.error(
            "❌ STATUS UPDATE ERROR:",
            error
        );

        alert(
            "Could not update train status. Check console."
        );
    }
}
// ==============================
// LOAD PLATFORMS
// ==============================

async function loadPlatforms() {

    const platformSnapshot = await getDocs(
        collection(db, "platforms")
    );

    const platforms = [];

    platformSnapshot.forEach((doc) => {

        platforms.push({
            id: doc.id,
            ...doc.data()
        });

    });
    console.log("🚉 Platforms:", platforms);
    displayPlatforms(platforms, currentAllocations);
    
    document.getElementById("totalPlatforms").textContent =
        platforms.length;
}

// ==============================
// DISPLAY LIVE PLATFORM STATUS
// ==============================

function displayPlatforms(platforms, allocations = []) {

    const platformList =
        document.getElementById("platformList");

    platformList.innerHTML = "";

    platforms.forEach((platform) => {

        const platformCard =
            document.createElement("div");

        // Find active allocation on this platform
        const activeTrain = allocations.find(
            allocation =>
                Number(allocation.platformNumber) ===
                    Number(platform.platformNumber) &&
                allocation.status === "allocated"
        );

        // ==============================
        // PLATFORM OCCUPIED
        // ==============================

        if (activeTrain) {

            platformCard.className =
                "platform-card platform-occupied";

            platformCard.innerHTML = `

                <h3>
                    🚉 Platform ${platform.platformNumber}
                </h3>

                <p class="platform-status occupied">
                    🔴 Occupied
                </p>

                <div class="current-train">

                    <strong>
                        🚆 ${activeTrain.trainNumber}
                    </strong>

                    <p>
                        ${activeTrain.trainName}
                    </p>

                    <small>
                        ${activeTrain.arrivalTime}
                        →
                        ${activeTrain.departureTime}
                    </small>

                </div>

            `;

        }

        // ==============================
        // PLATFORM AVAILABLE
        // ==============================

        else {

            platformCard.className =
                "platform-card platform-free";

            platformCard.innerHTML = `

                <h3>
                    🚉 Platform ${platform.platformNumber}
                </h3>

                <p class="platform-status available">
                    🟢 Available
                </p>

                <p class="no-train">
                    No train currently
                </p>

            `;
        }

        platformList.appendChild(platformCard);

    });
}

// ==============================
// AUTO PLATFORM ALLOCATION
// ==============================

async function autoAllocatePlatforms() {

    console.log("🚆 Starting automatic allocation...");

    try {

        // ==========================================
        // 1. GET ALL TRAINS
        // ==========================================

        const trainSnapshot = await getDocs(
            collection(db, "trains")
        );

        const trains = [];

        trainSnapshot.forEach((docSnap) => {

            trains.push({
                id: docSnap.id,
                ...docSnap.data()
            });

        });

        console.log("🚆 Trains:", trains);


        // ==========================================
        // 2. GET ALL PLATFORMS
        // ==========================================

        const platformSnapshot = await getDocs(
            collection(db, "platforms")
        );

        const platforms = [];

        platformSnapshot.forEach((docSnap) => {

            platforms.push({
                id: docSnap.id,
                ...docSnap.data(),
                trains: []
            });

        });

        console.log("🚉 Platforms:", platforms);


        // ==========================================
        // 3. GET EXISTING ALLOCATIONS
        // ==========================================

        const allocationSnapshot = await getDocs(
            collection(db, "allocations")
        );

        const allocations = [];

        allocationSnapshot.forEach((docSnap) => {

            allocations.push({
                id: docSnap.id,
                ...docSnap.data()
            });

        });

        console.log(
            "📊 Existing allocations:",
            allocations
        );


        // ==========================================
        // 4. RELEASE DEPARTED TRAINS
        // ==========================================

        for (const allocation of allocations) {

            const train = trains.find(
                t => t.id === allocation.trainId
            );

            if (!train) {
                continue;
            }

            const trainStatus =
                String(train.status || "")
                    .trim()
                    .toLowerCase();


            // Train has departed
            if (
                trainStatus === "departed" &&
                allocation.status === "allocated"
            ) {

                console.log(
                    "🚉 Releasing platform from departed train:",
                    train.trainNumber
                );


                await updateDoc(
                    doc(
                        db,
                        "allocations",
                        allocation.trainId
                    ),
                    {
                        status: "departed",
                        departedAt: serverTimestamp()
                    }
                );


                // Update local allocation
                allocation.status = "departed";


                console.log(
                    "✅ Platform released for train:",
                    train.trainNumber
                );
            }
        }


        // ==========================================
        // 5. CREATE LIST OF CURRENTLY ACTIVE
        //    ALLOCATIONS
        // ==========================================

        const activeAllocations =
            allocations.filter(
                allocation =>
                    allocation.status === "allocated"
            );


        console.log(
            "🟢 Active allocations:",
            activeAllocations
        );


        // ==========================================
        // 6. PUT ACTIVE TRAINS ON THEIR PLATFORMS
        // ==========================================

        for (const allocation of activeAllocations) {

            const platform =
                platforms.find(
                    p =>
                        Number(p.platformNumber) ===
                        Number(allocation.platformNumber)
                );

            if (platform) {

                platform.trains.push({
                    trainId: allocation.trainId,
                    trainNumber: allocation.trainNumber,
                    trainName: allocation.trainName,
                    arrivalTime: allocation.arrivalTime,
                    departureTime: allocation.departureTime
                });

            }
        }


        // ==========================================
        // 7. FIND ONLY ARRIVED TRAINS
        // ==========================================

        const arrivedTrains =
            trains.filter(train => {

                const status =
                    String(train.status || "")
                        .trim()
                        .toLowerCase();

                return status === "arrived";
            });


        console.log(
            "🔴 ARRIVED TRAINS FOUND:",
            arrivedTrains
        );


        // ==========================================
        // 8. ALLOCATE ARRIVED TRAINS
        // ==========================================

        for (const train of arrivedTrains) {


            // --------------------------------------
            // Check if already allocated
            // --------------------------------------

            const alreadyAllocated =
                activeAllocations.some(
                    allocation =>
                        allocation.trainId === train.id &&
                        allocation.status === "allocated"
                );


            if (alreadyAllocated) {

                console.log(
                    "ℹ️ Already allocated:",
                    train.trainNumber
                );

                continue;
            }


            // --------------------------------------
            // Find a free platform
            // --------------------------------------

            let assignedPlatform = null;


            for (const platform of platforms) {

                let conflict = false;


                // Check existing trains on platform
                for (
                    const existingTrain
                    of platform.trains
                ) {

                    if (
                        timesOverlap(
                            train.arrivalTime,
                            train.departureTime,

                            existingTrain.arrivalTime,
                            existingTrain.departureTime
                        )
                    ) {

                        conflict = true;
                        break;
                    }
                }


                // Platform is free
                if (!conflict) {

                    assignedPlatform = platform;
                    break;
                }
            }


            // ======================================
            // 9. SAVE ALLOCATION
            // ======================================

            if (assignedPlatform) {

                const allocation = {

                    trainId: train.id,

                    trainNumber:
                        train.trainNumber,

                    trainName:
                        train.trainName,

                    platformNumber:
                        assignedPlatform.platformNumber,

                    arrivalTime:
                        train.arrivalTime,

                    departureTime:
                        train.departureTime,

                    status: "allocated"
                };


                console.log(
                    "🚉 Allocating:",
                    train.trainNumber,
                    "→ Platform",
                    assignedPlatform.platformNumber
                );


                await setDoc(
                    doc(
                        db,
                        "allocations",
                        train.id
                    ),
                    {
                        ...allocation,
                        createdAt:
                            serverTimestamp()
                    }
                );


                // Add to platform's active trains
                assignedPlatform.trains.push({

                    trainId:
                        train.id,

                    trainNumber:
                        train.trainNumber,

                    trainName:
                        train.trainName,

                    arrivalTime:
                        train.arrivalTime,

                    departureTime:
                        train.departureTime
                });


                // Add to active allocations
                activeAllocations.push(
                    allocation
                );


                console.log(
                    "✅ Saved allocation for train:",
                    train.trainNumber
                );

            }


            // ======================================
            // 10. NO PLATFORM AVAILABLE
            // ======================================

            else {

                console.log(
                    "⚠️ No platform available for:",
                    train.trainNumber
                );


                await setDoc(
                    doc(
                        db,
                        "allocations",
                        train.id
                    ),
                    {

                        trainId:
                            train.id,

                        trainNumber:
                            train.trainNumber,

                        trainName:
                            train.trainName,

                        platformNumber:
                            null,

                        arrivalTime:
                            train.arrivalTime,

                        departureTime:
                            train.departureTime,

                        status:
                            "waiting",

                        createdAt:
                            serverTimestamp()
                    }
                );
            }
        }


        // ==========================================
        // 11. UPDATE PLATFORM STATUS
        // ==========================================

        for (const platform of platforms) {

            const isOccupied =
                platform.trains.length > 0;


            await updateDoc(
                doc(
                    db,
                    "platforms",
                    platform.id
                ),
                {
                    status:
                        isOccupied
                            ? "occupied"
                            : "available"
                }
            );
        }


        // ==========================================
        // 12. RELOAD EVERYTHING
        // ==========================================

        console.log(
            "🔄 Reloading dashboard..."
        );


        await loadPlatforms();


        // Reload allocations if you have this function
        if (typeof loadAllocations === "function") {
            await loadAllocations();
        }


        // Reload trains if you have this function
        if (typeof loadTrains === "function") {
            await loadTrains();
        }


        console.log(
            "✅ Platform allocation completed!"
        );

    }

    catch (error) {

        console.error(
            "❌ AUTO ALLOCATION ERROR:",
            error
        );

    }
}


// ==============================
// TIME FUNCTIONS
// ==============================

function convertTime(time) {

    const [hours, minutes] =
        time.split(":").map(Number);

    return hours * 60 + minutes;
}


function timesOverlap(
    arrival1,
    departure1,
    arrival2,
    departure2
) {

    const start1 = convertTime(arrival1);
    const end1 = convertTime(departure1);

    const start2 = convertTime(arrival2);
    const end2 = convertTime(departure2);

    return start1 < end2 && start2 < end1;
}
// ==============================
// DISPLAY PERFORM ALLOCATION
// ==============================

function displayAllocations(allocations) {

    const allocationList =
        document.getElementById("allocationList");

    allocationList.innerHTML = "";

    // ==============================
    // WAITING TRAINS
    // ==============================

    const waitingTrains =
        allocations.filter(
            allocation =>
                allocation.status === "waiting"
        );


    // ==============================
    // WAITING SECTION
    // ==============================

    if (waitingTrains.length > 0) {

        const waitingSection =
            document.createElement("div");

        waitingSection.className =
            "allocation-section";

        waitingSection.innerHTML = `
            <h3 class="allocation-section-title">
                🟡 WAITING FOR PLATFORM
            </h3>
        `;

        waitingTrains.forEach((allocation) => {

            const card =
                document.createElement("div");

            card.className =
                "allocation-card waiting";

            card.innerHTML = `

                <h3>
                    🚆 ${allocation.trainNumber}
                    - ${allocation.trainName}
                </h3>

                <p>
                    🔴 Arrived
                </p>

                <p>
                    ⏳ Waiting for available platform
                </p>

            `;

            waitingSection.appendChild(card);

        });

        allocationList.appendChild(
            waitingSection
        );
    }


    // ==============================
    // NOTHING WAITING
    // ==============================

    else {

        allocationList.innerHTML = `
            <p class="no-allocation">
                No trains waiting for a platform.
            </p>
        `;
    }
}

document
    .getElementById("autoAllocateBtn")
    .addEventListener(
        "click",
        autoAllocatePlatforms
    );

// ==============================
// LOAD SAVED ALLOCATIONS
// ==============================

async function loadAllocations() {

    try {

        const allocationSnapshot =
            await getDocs(
                collection(db, "allocations")
            );

        const allocationMap =
            new Map();

        allocationSnapshot.forEach(
            (docSnapshot) => {

                const allocation = {
                    id: docSnapshot.id,
                    ...docSnapshot.data()
                };

                allocationMap.set(
                    allocation.trainId,
                    allocation
                );

            }
        );

        const allocations =
            Array.from(
                allocationMap.values()
            );

        currentAllocations =
            allocations;

        console.log(
            "📊 Saved allocations:",
            allocations
        );

        displayAllocations(
            allocations
        );

        updateAllocationStats(
            allocations
        );

        // Refresh platform display
        await loadPlatforms();

    } catch (error) {

        console.error(
            "❌ Error loading allocations:",
            error
        );

    }
}

// ==============================
// UPDATE DASHBOARD STATS
// ==============================

function updateAllocationStats(allocations) {

    const allocatedCount = allocations.filter(
        allocation => allocation.status === "allocated"
    ).length;

    const conflictCount = allocations.filter(
        allocation => allocation.status === "conflict"
    ).length;

    document.getElementById("allocatedCount").textContent =
        allocatedCount;

    document.getElementById("conflictCount").textContent =
        conflictCount;

    console.log("Allocated:", allocatedCount);
    console.log("Conflicts:", conflictCount);
}

// ==============================
// LOAD DATA
// ==============================
async function loadAllData() {

    try {

        console.log("⏳ Loading RailOpt data...");

        await Promise.all([
            loadTrains(),
            loadPlatforms(),
            loadAllocations()
        ]);

        console.log("✅ All data loaded!");

    } catch (error) {

        console.error("❌ Error loading data:", error);

    }
}

loadAllData();

// ==============================
// ADD TRAIN
// ==============================

document
    .getElementById("addTrainBtn")
    .addEventListener("click", showAddTrainForm);


function showAddTrainForm() {

    // Prevent opening multiple forms
    if (document.getElementById("addTrainForm")) {
        return;
    }

    const trainSection =
        document.getElementById("trains");

    const formContainer =
        document.createElement("div");

    formContainer.id = "addTrainForm";

    formContainer.className =
        "add-train-form";

    formContainer.innerHTML = `

        <h3>Add New Train</h3>

        <input
            type="text"
            id="newTrainNumber"
            placeholder="Train Number"
        >

        <input
            type="text"
            id="newTrainName"
            placeholder="Train Name"
        >

        <label>
            Arrival Time
        </label>

        <input
            type="time"
            id="newArrivalTime"
        >

        <label>
            Departure Time
        </label>

        <input
            type="time"
            id="newDepartureTime"
        >

        <label>
            Priority
        </label>

        <select id="newTrainPriority">

            <option value="1">1 - Highest</option>
            <option value="2">2</option>
            <option value="3" selected>3 - Normal</option>
            <option value="4">4</option>
            <option value="5">5 - Lowest</option>

        </select>

        <div class="form-buttons">

            <button
                id="saveTrainBtn"
                class="primary-btn"
            >
                Add Train
            </button>

            <button
                id="cancelTrainBtn"
                class="secondary-btn"
            >
                Cancel
            </button>

        </div>
    `;

    const trainList = document.getElementById("trainList");

    trainSection.insertBefore(formContainer, trainList);

    // Save button
    document
        .getElementById("saveTrainBtn")
        .addEventListener(
            "click",
            addNewTrain
        );


    // Cancel button
    document
        .getElementById("cancelTrainBtn")
        .addEventListener(
            "click",
            () => {
                formContainer.remove();
            }
        );
}

// ==============================
// SAVE NEW TRAIN TO FIREBASE
// ==============================

async function addNewTrain() {

    const trainNumber =
        document
            .getElementById("newTrainNumber")
            .value
            .trim();

    const trainName =
        document
            .getElementById("newTrainName")
            .value
            .trim();

    const arrivalTime =
        document
            .getElementById("newArrivalTime")
            .value;

    const departureTime =
        document
            .getElementById("newDepartureTime")
            .value;

    const priority =
        Number(
            document
                .getElementById("newTrainPriority")
                .value
        );


    // ==============================
    // VALIDATION
    // ==============================

    if (
        !trainNumber ||
        !trainName ||
        !arrivalTime ||
        !departureTime
    ) {

        alert(
            "Please fill all train details."
        );

        return;
    }


    if (arrivalTime >= departureTime) {

        alert(
            "Departure time must be after arrival time."
        );

        return;
    }


    try {

        const train = {

            trainNumber:
                trainNumber,

            trainName:
                trainName,

            arrivalTime:
                arrivalTime,

            departureTime:
                departureTime,

            priority:
                priority,

            // New trains always start here
            status:
                "upcoming"
        };


        await addDoc(
            collection(db, "trains"),
            train
        );


        console.log(
            "✅ New train added:",
            train
        );


        // Remove form
        const form =
            document.getElementById(
                "addTrainForm"
            );

        if (form) {
            form.remove();
        }


        // Refresh train list
        await loadTrains();


    } catch (error) {

        console.error(
            "❌ Error adding train:",
            error
        );

        alert(
            "Failed to add train."
        );
    }
}

// ==============================
// LIVE CURRENT TIME
// ==============================

function updateCurrentTime() {

    const timeElement =
        document.getElementById("currentTime");

    if (!timeElement) return;

    const now = new Date();

    timeElement.textContent =
        now.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
}
// Start live clock
updateCurrentTime();

setInterval(updateCurrentTime, 1000);
// // ==============================
// // SEED FRESH TEST DATA
// // RUN ONLY ONCE
// // ==============================

// async function seedFreshData() {

//     // ==============================
//     // PLATFORMS
//     // ==============================

//     const platforms = [
//         {
//             platformNumber: 1,
//             status: "available"
//         },
//         {
//             platformNumber: 2,
//             status: "available"
//         },
//         {
//             platformNumber: 3,
//             status: "available"
//         },
//         {
//             platformNumber: 4,
//             status: "available"
//         },
//         {
//             platformNumber: 5,
//             status: "available"
//         }
//     ];

//     for (const platform of platforms) {

//         await addDoc(
//             collection(db, "platforms"),
//             platform
//         );

//     }

//     console.log("🚉 5 platforms added");


//     // ==============================
//     // TRAINS
//     // ==============================

//     const trains = [
//         {
//             trainId: "train12632",
//             trainNumber: "12632",
//             trainName: "Chennai Express",
//             arrivalTime: "11:00",
//             departureTime: "11:30",
//             priority: 1,
//             status: "upcoming"
//         },

//         {
//             trainId: "train12805",
//             trainNumber: "12805",
//             trainName: "Janmabhoomi Express",
//             arrivalTime: "11:05",
//             departureTime: "11:35",
//             priority: 2,
//             status: "upcoming"
//         },

//         {
//             trainId: "train12701",
//             trainNumber: "12701",
//             trainName: "Rajdhani Express",
//             arrivalTime: "11:10",
//             departureTime: "11:40",
//             priority: 3,
//             status: "upcoming"
//         },

//         {
//             trainId: "train12760",
//             trainNumber: "12760",
//             trainName: "Charminar Express",
//             arrivalTime: "11:15",
//             departureTime: "11:45",
//             priority: 4,
//             status: "upcoming"
//         },

//         {
//             trainId: "train17015",
//             trainNumber: "17015",
//             trainName: "Visakha Express",
//             arrivalTime: "11:20",
//             departureTime: "11:50",
//             priority: 5,
//             status: "upcoming"
//         },

//         {
//             trainId: "train12738",
//             trainNumber: "12738",
//             trainName: "Gowthami Express",
//             arrivalTime: "11:25",
//             departureTime: "11:55",
//             priority: 6,
//             status: "upcoming"
//         }
//     ];


//     for (const train of trains) {

//         await setDoc(
//             doc(
//                 db,
//                 "trains",
//                 train.trainId
//             ),
//             train
//         );

//     }

//     console.log("🚆 6 trains added");

//     console.log("🎉 FRESH DATA ADDED!");
// }


// // ==============================
// // RUN ONCE
// // ==============================

// seedFreshData();
