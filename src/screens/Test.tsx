import React, { useEffect, useState } from "react";
import { GetTeachersResult, Teacher } from "../types/types";

const Test: React.FC = () => {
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

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div>HELLO</div>
        {/* Content Area */}
      </main>
    </div>
  );
};

export default Test;
