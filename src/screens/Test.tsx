import React, { useEffect, useState } from "react";
import Dashboard from "../components/Dashboard";
import AddTeacherForm from "../form/AddTeacherForm";
import AddSubjectForm from "../form/AddSubjectForm";
import AddClassForm from "../form/AddClassForm";
import AddLevelForm from "../form/AddLevelForm";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import { GetTeachersResult, Teacher } from "../types/types";

const Test: React.FC = () => {
  const [currentView, setCurrentView] = useState<string>("dashboard");

  const renderView = () => {
    switch (currentView) {
      case "dashboard":
        return <Dashboard setCurrentView={setCurrentView} />;
      case "teachers":
        return <AddTeacherForm setCurrentView={setCurrentView} />;
      case "subjects":
        return <AddSubjectForm setCurrentView={setCurrentView} />;
      case "levels":
        return <AddLevelForm setCurrentView={setCurrentView} />;
      case "classes":
        return <AddClassForm setCurrentView={setCurrentView} />;
      case "timetable":
        return (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold text-gray-900">
              Timetable Management
            </h2>
            <p className="text-gray-600 mt-2">
              Timetable feature coming soon...
            </p>
          </div>
        );
      case "settings":
        return (
          <div className="text-center py-20">
            <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
            <p className="text-gray-600 mt-2">Settings panel coming soon...</p>
          </div>
        );
      default:
        return <Dashboard setCurrentView={setCurrentView} />;
    }
  };
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTeachers = async () => {
      try {
        const result: GetTeachersResult =
          await window.electronAPI.getTeachers();
        console.log(result.success);
        if (result.success) {
          setTeachers(result.data);
          setError(null);
        } else {
          setTeachers([]);
          setError(result.error);
        }
      } catch (err) {
        setTeachers([]);
        setError((err as Error).message || "Unknown error");
      } finally {
        setLoading(false);
      }
    };

    fetchTeachers();
  }, []);
  console.log(
    teachers,
    "===============>",
    "loading: ",
    loading,
    "error: ",
    error
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <Sidebar currentView={currentView} setCurrentView={setCurrentView} />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header />

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">{renderView()}</div>
      </main>
    </div>
  );
};

export default Test;
