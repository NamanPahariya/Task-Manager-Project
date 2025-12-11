// ============================================
// DOM Element References
// ============================================
// Selecting all necessary DOM elements that we'll interact with
const taskForm = document.querySelector("#task-form"); // Form for adding new tasks
const taskInput = document.querySelector("#task-input"); // Input field for task title
const filterBtns = document.querySelectorAll(".filter-btn"); // Filter buttons (All, Pending, Completed)
const error = document.querySelector(".error"); // Error message container
const loader = document.querySelector(".loader"); // Loading spinner element
const taskList = document.querySelector("#task-list"); // Unordered list to display tasks
const statsDiv = document.querySelector(".stats"); // Statistics display container

// ============================================
// Configuration
// ============================================
// JSONPlaceholder API endpoint - a free fake REST API for testing
// _limit=5 restricts the response to only 5 todos
const BaseURL = "https://jsonplaceholder.typicode.com/todos?_limit=5";

// ============================================
// Utility Functions
// ============================================

/**
 * Generates a unique ID using current timestamp
 * Used for creating unique identifiers for new tasks
 * @returns {number} Current timestamp in milliseconds
 */
const generateId = () => Date.now();

/**
 * Shows the loading spinner by adding 'show' class
 * Called before API requests to indicate loading state
 */
const showLoader = () => {
  loader.classList.add("show");
};

/**
 * Hides the loading spinner by removing 'show' class
 * Called after API requests complete (success or failure)
 */
const hideLoader = () => {
  loader.classList.remove("show");
};

/**
 * Displays error message temporarily
 * Shows for 3 seconds then auto-hides
 */
const showError = () => {
  error.classList.add("show");

  setTimeout(() => {
    error.classList.remove("show");
  }, 3000);
};

// ============================================
// State Management
// ============================================
let tasks = []; // Array to store all task objects
let currentFilter = "all"; // Current filter state: 'all', 'pending', or 'completed'

// ============================================
// API Functions (CRUD Operations)
// ============================================

/**
 * GET Request - Fetches initial tasks from API
 * Demonstrates basic fetch() usage for retrieving data
 * Note: Currently only logs data, doesn't populate tasks array
 */
const fetchTask = async () => {
  const response = await fetch(`${BaseURL}`);
  const data = await response.json(); // Parse JSON response
  console.log(data);
};

// Initial fetch on page load
fetchTask();

/**
 * POST Request - Creates a new task
 * @param {string} title - The title/text of the new task
 * 
 * Flow:
 * 1. Show loader to indicate processing
 * 2. Send POST request with task data
 * 3. Create local task object with generated ID
 * 4. Add to beginning of tasks array (newest first)
 * 5. Re-render the task list
 * 6. Clear input field
 */
async function addTask(title) {
  showLoader();
  try {
    // POST request to create task on server
    const response = await fetch(`${BaseURL}`, {
      method: "POST",
      headers: {
        "Content-type": "application/json", // Specify JSON content
      },
      body: JSON.stringify({
        title: title,
        userId: 1,
        completed: false, // New tasks start as incomplete
      }),
    });

    const data = await response.json();

    // Create local task object
    // Note: We use our own ID because JSONPlaceholder always returns id: 201
    const newTask = {
      title: data.title,
      id: generateId(), // Generate unique local ID
      completed: data.completed,
    };

    // Prepend new task to array (spread operator)
    tasks = [newTask, ...tasks];
    renderTask(); // Update UI
    taskInput.value = ""; // Clear input field
  } catch (error) {
    console.log(error);
  } finally {
    // Always hide loader, regardless of success/failure
    hideLoader();
  }

  console.log(tasks, "task checking");
}

/**
 * DELETE Request - Removes a task
 * @param {number} id - The unique ID of the task to delete
 * 
 * Uses filter() to create new array excluding the deleted task
 */
async function deleteTask(id) {
  try {
    // Send DELETE request to API
    const response = await fetch(`${BaseURL}/${id}`, {
      method: "DELETE",
    });
    
    // Remove task from local array using filter
    // filter() keeps items that return true, removes those that return false
    tasks = tasks.filter((task) => task.id !== id);
    console.log(tasks);
    renderTask(); // Update UI
  } catch (error) {
    console.log(error);
  }
}

/**
 * PATCH Request - Toggles task completion status
 * @param {number} id - The unique ID of the task to toggle
 * 
 * PATCH is used for partial updates (only updating 'completed' field)
 * PUT would replace the entire resource
 */
const toggleTask = async (id) => {
  try {
    // Find the task to get its current completed status
    const task = tasks.find((task) => task.id === id);
    
    // Send PATCH request with toggled completed value
    const response = await fetch(`${BaseURL}/${id}`, {
      method: "PATCH",
      headers: {
        "Content-type": "application/json",
      },
      body: JSON.stringify({
        completed: !task.completed, // Toggle: true becomes false, false becomes true
      }),
    });

    const data = await response.json();
    console.log(data);
    
    // Update local state using map()
    // map() creates new array, replacing the matching task with updated version
    tasks = tasks.map((t) =>
      t.id === id
        ? {
            ...t, // Spread existing properties
            completed: !t.completed, // Override completed with toggled value
          }
        : t // Return unchanged for non-matching tasks
    );

    renderTask(); // Update UI
    console.log(tasks);
  } catch (error) {
    console.log(error);
  }
};

// ============================================
// Rendering Functions
// ============================================

/**
 * Renders the task list to the DOM
 * 
 * Flow:
 * 1. Clear existing list content
 * 2. Apply current filter to tasks
 * 3. Create and append list items for each filtered task
 * 4. Update statistics display
 */
const renderTask = () => {
  taskList.innerHTML = ""; // Clear existing tasks from DOM
  const task = tasks;

  // Get filtered tasks based on current filter selection
  const FilteredTask = filter(tasks, currentFilter);
  
  // Iterate through filtered tasks and create DOM elements
  FilteredTask.forEach((task) => {
    // Destructure task properties for cleaner code
    const { id, title, completed } = task;

    // Create list item element
    const li = document.createElement("li");
    // Add 'completed' class conditionally for styling
    li.className = `task-item ${completed ? "completed" : ""}`;

    // Build inner HTML with checkbox, title, and delete button
    // data-id attributes store task ID for event handling
    li.innerHTML = `
        <input type = "checkbox" class = "task-checkbox" ${
          completed ? "checked" : ""
        } data-id= ${id} >
        <span class="task-title">${title}</span>
        <button class="delete-btn" data-id = "${id}">Delete</button>
        `;

    // Append to task list
    taskList.appendChild(li);
  });

  // Update task statistics after rendering
  updateStats();

  console.log(task);
};

/**
 * Updates the statistics display
 * Shows total, completed, and pending task counts
 * 
 * Uses reduce() to count completed tasks
 */
function updateStats() {
  const total = tasks.length;

  // Count completed tasks using reduce
  // reduce() accumulates a single value from array
  const completed = tasks.reduce((count, task) => {
    return task.completed ? count + 1 : count; // Increment if completed
  }, 0); // Start count at 0

  // Calculate pending (simple subtraction)
  const pending = total - completed;

  // Update stats display HTML
  statsDiv.innerHTML = `
    Total: <span>${total} </span>|
    Completed:<span>${completed} </span> | 
    Pending : <span>${pending} </span>`;
}

// Initial render on page load
renderTask();

/**
 * Filters tasks based on current filter selection
 * @param {Array} tasks - Array of task objects
 * @param {string} currentFilter - Filter type: 'all', 'pending', or 'completed'
 * @returns {Array} Filtered array of tasks
 */
function filter(tasks, currentFilter) {
  switch (currentFilter) {
    case "pending":
      // Return only incomplete tasks
      return tasks.filter((task) => !task.completed);
    case "completed":
      // Return only completed tasks
      return tasks.filter((task) => task.completed);
    default:
      // 'all' - return all tasks unchanged
      return tasks;
  }
}

// ============================================
// Event Listeners
// ============================================

/**
 * Form Submit Handler
 * Prevents default form submission and adds new task
 */
taskForm.addEventListener("submit", (e) => {
  e.preventDefault(); // Prevent page reload

  console.log(taskInput.value.trim());

  const title = taskInput.value.trim(); // Remove whitespace

  addTask(title);
});

/**
 * Task List Click Handler (Event Delegation)
 * 
 * Instead of adding listeners to each checkbox/button,
 * we use event delegation - one listener on parent element
 * This handles dynamically added elements automatically
 */
taskList.addEventListener("click", (e) => {
  const target = e.target; // Element that was actually clicked
  console.log(target);
  
  // Get task ID from data attribute, convert to number
  const id = Number(target.dataset.id);

  console.log(id);
  
  // Check if checkbox was clicked
  if (target.classList.contains("task-checkbox")) {
    toggleTask(id);
  }

  // Check if delete button was clicked
  if (target.classList.contains("delete-btn")) {
    deleteTask(id);
  }
});

/**
 * Filter Button Click Handlers
 * Updates active state and applies selected filter
 */
filterBtns.forEach((btn) => {
  btn.addEventListener("click", (e) => {
    const target = e.target;
    console.log(target);

    // Remove 'active' class from all filter buttons
    filterBtns.forEach((b) => b.classList.remove("active"));

    // Add 'active' class to clicked button
    e.target.classList.add("active");

    // Update current filter from button's data attribute
    currentFilter = e.target.dataset.filter;

    // Re-render with new filter applied
    renderTask();
  });
});