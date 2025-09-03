import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { Plus, Play, Clock, BarChart, FileText } from 'lucide-react';
import { RecordingView } from './RecordingView';
import { PDFViewer } from '../components/PDFViewer';

export function Lectures() {
  return (
    <Routes>
      <Route path="/" element={<LecturesList />} />
      <Route path="/record" element={<RecordingView />} />
      <Route path="/pdf" element={<PDFViewer />} />
    </Routes>
  );
}

function LecturesList() {
  const lectures = [
    {
      id: '1',
      title: 'Introduction to Calculus',
      duration: '45 minutes',
      date: 'Today',
      progress: 100,
    },
    {
      id: '2',
      title: 'Linear Algebra Basics',
      duration: '60 minutes',
      date: 'Yesterday',
      progress: 75,
    },
    {
      id: '3',
      title: 'Quantum Physics Overview',
      duration: '90 minutes',
      date: '2 days ago',
      progress: 50,
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Lectures</h2>
          <p className="text-gray-600 dark:text-gray-300">Record and manage your lecture notes</p>
        </div>
        <div className="flex space-x-4">
          <Link
            to="/lectures/record"
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 sm:w-auto w-full"
          >
            <Plus size={20} />
            <span>New Recording</span>
          </Link>
          <Link
            to="/lectures/pdf"
            className="flex items-center justify-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition-all duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 sm:w-auto w-full"
          >
            <FileText size={20} />
            <span>Upload PDF</span>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:gap-6">
        {lectures.map((lecture) => (
          <div
            key={lecture.id}
            className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 sm:p-6 hover:shadow-md transition-shadow transform hover:-translate-y-0.5 duration-200"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-2 flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white line-clamp-2">{lecture.title}</h3>
                <div className="flex flex-wrap gap-3 text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center">
                    <Clock size={16} className="mr-1 flex-shrink-0" />
                    <span>{lecture.duration}</span>
                  </div>
                  <div className="flex items-center">
                    <BarChart size={16} className="mr-1 flex-shrink-0" />
                    <span>{lecture.progress}% Complete</span>
                  </div>
                </div>
              </div>
              <button 
                className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/50 rounded-lg transition-colors sm:self-start self-end"
                aria-label="Play lecture"
              >
                <Play size={20} />
              </button>
            </div>
            <div className="mt-4">
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-blue-600 dark:bg-blue-500 h-2 rounded-full transition-all duration-300 ease-in-out"
                  style={{ width: `${lecture.progress}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {lectures.length === 0 && (
        <div className="text-center py-12">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-8">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No lectures yet</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">Start by recording your first lecture</p>
            <Link
              to="/lectures/record"
              className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition-all duration-200"
            >
              <Plus size={20} />
              <span>New Recording</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}