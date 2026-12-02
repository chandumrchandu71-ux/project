# StudyDesk — Student Task Manager

## 1. Project Title
**StudyDesk — Student Task Manager**

---

## 2. Project Description
StudyDesk is a lightweight, responsive academic task and assignment management web application designed specifically for college students. Built entirely with **HTML5, CSS3, and Vanilla JavaScript**, it helps students organize coursework, track submission deadlines, prioritize assignments, and monitor completion progress directly in their web browser without requiring a backend server, database, or external account.

---

## 3. Problem Statement
College students regularly juggle multiple courses, lab submissions, problem sets, and reading assignments at the same time. Relying on scattered paper notes or complex enterprise project-management tools often leads to missed deadlines, unclear priorities, and unnecessary setup overhead. Students need a fast, distraction-free tool that works immediately in any browser and keeps their task list available across page refreshes.

---

## 4. Proposed Solution
StudyDesk provides a clean, single-page academic workspace that runs entirely on the client side:
- **Structured Task Capture**: A validated input form captures assignment titles, course/subject codes, due dates, priority levels, and optional study notes.
- **Instant Organization**: Students can search tasks by keyword, filter by completion status (`All`, `Pending`, `Completed`) or subject, and sort by earliest deadline, highest priority, or newest added.
- **Automatic Local Persistence**: All tasks are saved automatically in the browser's `localStorage` API, preserving data across browser reloads with zero server or database setup.

---

## 5. Technologies Used
- **HTML5**: Semantic page landmarks (`<header>`, `<main>`, `<section>`, `<footer>`), accessible forms, ARIA live regions, and clean document structure.
- **CSS3**: Responsive Flexbox and CSS Grid layouts, custom CSS properties (variables), clean typography, accessible focus states, and smooth micro-transitions.
- **Vanilla JavaScript (ES6+)**: DOM manipulation, form validation, state management, dynamic filtering/sorting, CSV export using `Blob`, and `localStorage` persistence.

*No external frameworks, libraries, databases, APIs, or backend servers are required.*

---

## 6. Key Features
- **Full Task Management (CRUD)**: Add new assignments, edit existing task details, mark tasks as completed or pending, and delete tasks with inline confirmation.
- **Input Validation & Feedback**: Validates required fields (minimum title length, subject name, and due date), highlights invalid fields, and displays clear success or error banners.
- **Live Progress Summary**: Displays real-time totals for All Tasks, Pending Tasks, Completed Tasks, and overall Completion Rate with a visual progress bar.
- **Overdue Awareness**: Automatically highlights pending tasks whose due date is earlier than today.
- **Search, Filter & Sort**: Filter by status tabs (`All`, `Pending`, `Completed`), filter dynamically by course/subject, search across titles/subjects/notes, and sort by due date, priority, or creation order.
- **Empty State Handling**: Provides clear guidance when no tasks exist or when active filters return zero matches, including one-click sample task loading.
- **CSV Export**: Export all saved tasks to a downloadable `.csv` spreadsheet directly from the browser.
- **Browser Persistence**: Saves and restores all tasks automatically using `localStorage` (`studydesk_tasks_v1`).

---

## 7. Project Folder Structure
```text
studydesk-task-manager/
│
├── index.html      # Semantic HTML5 structure and page layout
├── style.css       # Responsive CSS3 styling and layout rules
├── script.js       # Vanilla JavaScript logic, validation, and localStorage
└── README.md       # Project documentation
```

---

## 8. Installation and Execution Instructions

Because StudyDesk uses only pure frontend web technologies, no installation of Node.js, databases, or build tools is needed.

### Option 1: Open Directly in a Browser
1. Download or clone this repository to your computer:
   ```bash
   git clone <your-repository-url>
   ```
2. Open the project folder (`studydesk-task-manager/`).
3. Double-click `index.html` (or right-click -> **Open with** -> Chrome / Edge / Firefox / Safari).

### Option 2: Run Using VS Code Live Server
1. Open the project folder in **Visual Studio Code**.
2. Install the **Live Server** extension (by Ritwick Dey) if not already installed.
3. Right-click `index.html` in the Explorer sidebar and select **Open with Live Server**.
4. The application will open automatically in your default browser (usually at `http://127.0.0.1:5500`).

---

## 9. How to Use the Application
1. **Add a Task**: Fill in the **Task Title**, **Course / Subject** (e.g., `CS302`), **Due Date**, **Priority Level**, and optional **Notes**, then click **Add Task**.
2. **Load Sample Data (Optional)**: Click **Load Sample Tasks** in the overview bar (or empty state) to populate realistic example assignments for quick testing.
3. **Complete a Task**: Click the checkbox next to any assignment to mark it as completed. The summary counters and completion bar update immediately.
4. **Edit a Task**: Click **Edit** on any task row to load its details into the form, make your changes, and click **Save Changes** (or **Cancel Edit**).
5. **Delete a Task**: Click **Delete** on a task row and click **Confirm Delete** to remove it.
6. **Search & Filter**: Use the search bar, status tabs (`All`, `Pending`, `Completed`), subject dropdown, and sort selector to focus on specific deadlines.
7. **Export or Clear**: Use **Export CSV** to download a spreadsheet copy of your tasks, **Clear Completed** to remove finished items, or **Clear All Data** in the footer to reset local storage.

---

## 10. Future Enhancements
- Add a dark/light theme preference saved in `localStorage`.
- Add recurring weekly study reminders or timetable blocks.
- Allow importing tasks back from a previously exported `.csv` or `.json` file.
- Add keyboard shortcuts (such as pressing `/` to focus the search bar).
- Include optional Pomodoro focus timer integration per task.
