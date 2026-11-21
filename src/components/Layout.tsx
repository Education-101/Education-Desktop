import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";
import { InboxProvider } from "../hooks/useInbox";

const Layout: React.FC = () => {
  return (
    <InboxProvider>
    <div className="flex h-screen bg-gray-50 overflow-hidden print:block print:h-auto print:overflow-visible">
      {/* Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header />

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8 print:overflow-visible print:p-0">
          <Outlet />
        </div>
      </main>
    </div>
    </InboxProvider>
  );
};

export default Layout;
