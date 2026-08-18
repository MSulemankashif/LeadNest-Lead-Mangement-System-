import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import PageHeader from "../../components/PageHeader";
import AddTaskModal from "../../components/AddTaskModal";
import api from "../../api/axios";
import { TASK_TYPE_ICONS } from "../../utils/stages";

const groupByDay = (tasks) => {
  const groups = {};
  tasks.forEach((t) => {
    const key = new Date(t.dueDate).toDateString();
    if (!groups[key]) groups[key] = [];
    groups[key].push(t);
  });
  return groups;
};

const dayLabel = (dateStr) => {
  const date = new Date(dateStr);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  return date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" });
};

const Calendar = () => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCompleted, setShowCompleted] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/tasks", { params: { completed: showCompleted ? undefined : "false" } });
      setTasks(data.tasks);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [showCompleted]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const toggleComplete = async (taskId) => {
    try {
      await api.patch(`/tasks/${taskId}/complete`);
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`);
      fetchTasks();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const groups = groupByDay(tasks);
  const sortedDays = Object.keys(groups).sort((a, b) => new Date(a) - new Date(b));
  const now = new Date();

  return (
    <div>
      <PageHeader
        title="Calendar"
        subtitle="Follow-ups, calls, and showings — nothing falls through the cracks."
        action={<button className="btn-primary" onClick={() => setShowModal(true)}>+ Add follow-up</button>}
      />

      <div className="p-8">
        <label className="flex items-center gap-2 text-sm text-stone mb-5">
          <input type="checkbox" checked={showCompleted} onChange={(e) => setShowCompleted(e.target.checked)} />
          Show completed
        </label>

        {loading ? (
          <p className="text-stone">Loading…</p>
        ) : sortedDays.length === 0 ? (
          <div className="card p-12 text-center text-stone">No upcoming follow-ups. Add one to stay on top of your leads.</div>
        ) : (
          <div className="space-y-6">
            {sortedDays.map((day) => (
              <div key={day}>
                <h3 className="text-sm font-semibold text-stone mb-2">{dayLabel(day)}</h3>
                <div className="card divide-y divide-line">
                  {groups[day]
                    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
                    .map((t) => {
                      const overdue = !t.completed && new Date(t.dueDate) < now;
                      return (
                        <div key={t._id} className="flex items-center gap-4 px-5 py-3">
                          <input
                            type="checkbox"
                            checked={t.completed}
                            onChange={() => toggleComplete(t._id)}
                            className="shrink-0"
                          />
                          <span className="text-lg shrink-0">{TASK_TYPE_ICONS[t.type]}</span>
                          <div className="flex-1 min-w-0">
                            <p className={`text-sm ${t.completed ? "line-through text-stone" : "text-ink"}`}>
                              {t.title}
                            </p>
                            <p className="text-xs text-stone">
                              {new Date(t.dueDate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                              {t.lead && (
                                <>
                                  {" · "}
                                  <Link to={`/dashboard/leads/${t.lead._id}`} className="hover:text-clay">
                                    {t.lead.name}
                                  </Link>
                                </>
                              )}
                              {t.assignedTo && ` · ${t.assignedTo.name}`}
                            </p>
                          </div>
                          {overdue && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brick/10 text-brick border border-brick/30 shrink-0">
                              Overdue
                            </span>
                          )}
                          <button onClick={() => deleteTask(t._id)} className="text-stone hover:text-brick text-sm shrink-0">
                            &times;
                          </button>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <AddTaskModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            fetchTasks();
          }}
        />
      )}
    </div>
  );
};

export default Calendar;
