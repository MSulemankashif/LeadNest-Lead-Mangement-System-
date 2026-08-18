const asyncHandler = require("express-async-handler");
const Task = require("../models/Task");

// @desc    List tasks with filters
// @route   GET /api/tasks?from=&to=&completed=&assignedTo=&leadId=
exports.getTasks = asyncHandler(async (req, res) => {
  const { from, to, completed, assignedTo, leadId } = req.query;
  const filter = { agency: req.user.agency };

  if (req.user.role === "agent") filter.assignedTo = req.user._id;
  else if (assignedTo) filter.assignedTo = assignedTo;

  if (leadId) filter.lead = leadId;
  if (completed !== undefined) filter.completed = completed === "true";
  if (from || to) {
    filter.dueDate = {};
    if (from) filter.dueDate.$gte = new Date(from);
    if (to) filter.dueDate.$lte = new Date(to);
  }

  const tasks = await Task.find(filter)
    .populate("lead", "name phone")
    .populate("property", "title")
    .populate("assignedTo", "name")
    .sort({ dueDate: 1 });

  res.status(200).json({ success: true, tasks });
});

// @desc    Create a task / follow-up
// @route   POST /api/tasks
exports.createTask = asyncHandler(async (req, res) => {
  const { title, type, notes, lead, property, assignedTo, dueDate } = req.body;

  if (!title || !dueDate) {
    res.status(400);
    throw new Error("Title and due date are required.");
  }

  const task = await Task.create({
    agency: req.user.agency,
    title,
    type,
    notes,
    lead: lead || null,
    property: property || null,
    assignedTo: assignedTo || req.user._id,
    createdBy: req.user._id,
    dueDate,
  });

  res.status(201).json({ success: true, message: "Task added.", task });
});

// @desc    Update a task (reschedule, edit, reassign)
// @route   PATCH /api/tasks/:id
exports.updateTask = asyncHandler(async (req, res) => {
  const allowed = ["title", "type", "notes", "assignedTo", "dueDate"];
  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const task = await Task.findOneAndUpdate({ _id: req.params.id, agency: req.user.agency }, updates, {
    new: true,
    runValidators: true,
  });

  if (!task) {
    res.status(404);
    throw new Error("Task not found.");
  }

  res.status(200).json({ success: true, message: "Task updated.", task });
});

// @desc    Toggle complete
// @route   PATCH /api/tasks/:id/complete
exports.toggleComplete = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, agency: req.user.agency });
  if (!task) {
    res.status(404);
    throw new Error("Task not found.");
  }

  task.completed = !task.completed;
  task.completedAt = task.completed ? new Date() : null;
  await task.save();

  res.status(200).json({ success: true, task });
});

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, agency: req.user.agency });
  if (!task) {
    res.status(404);
    throw new Error("Task not found.");
  }
  res.status(200).json({ success: true, message: "Task deleted." });
});
