// src/components/Navbar.jsx
import { useState } from 'react';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="bg-white shadow-md px-4 py-3 flex justify-between items-center relative">
      {/* Logo */}
      <div className="text-xl font-bold text-indigo-600">TaskManager</div>

      {/* Desktop Menu */}
      <div className="hidden md:flex items-center space-x-6">
        <a href="#" className="text-gray-700 hover:text-indigo-600">Dashboard</a>
        <a href="#" className="text-gray-700 hover:text-indigo-600">Tasks</a>
        <a href="#" className="text-gray-700 hover:text-indigo-600">Calendar</a>
        <a href="#" className="text-gray-700 hover:text-indigo-600">Reports</a>
        <img
          src="/avatar.png" // Place your avatar image in public folder
          alt="User Avatar"
          className="w-8 h-8 rounded-full border"
        />
      </div>

      {/* Mobile Menu Toggle */}
      <button
        className="md:hidden text-2xl text-gray-700 focus:outline-none"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? '✖' : '☰'}
      </button>

      {/* Mobile Menu */}
      {isOpen && (
        <div className="absolute top-16 left-0 w-full bg-white shadow-md flex flex-col space-y-4 p-4 md:hidden z-10">
          <a href="#" className="text-gray-700 hover:text-indigo-600">Dashboard</a>
          <a href="#" className="text-gray-700 hover:text-indigo-600">Tasks</a>
          <a href="#" className="text-gray-700 hover:text-indigo-600">Calendar</a>
          <a href="#" className="text-gray-700 hover:text-indigo-600">Reports</a>
          <a href="#" className="text-gray-700 hover:text-indigo-600">Profile</a>
        </div>
      )}
    </nav>
  );
}
