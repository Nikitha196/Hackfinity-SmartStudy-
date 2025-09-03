import React, { useEffect, useState } from 'react';
import { Brain, BookOpen, Users, Clock, Edit2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { generateFeynmanExplanation } from '../lib/gemini';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import type { Lecture, UserProfile } from '../types';

const defaultInsights = [
  "Break complex topics into smaller, manageable chunks to improve understanding",
  "Use active recall techniques like self-quizzing to strengthen memory",
  "Create mind maps to visualize connections between different concepts",
  "Take regular breaks using the Pomodoro Technique to maintain focus",
  "Teach concepts to others to reinforce your own understanding"
];

export function Dashboard() {
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [insights, setInsights] = useState<string[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    full_name: '',
    country: '',
    state: '',
    education_level: '',
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
    fetchRecentLectures();
    generateAIInsights();
  }, []);

  const fetchUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error) throw error;

      setProfile(profile);
      setEditForm({
        full_name: profile.full_name || '',
        country: profile.country || '',
        state: profile.state || '',
        education_level: profile.education_level || '',
      });
    } catch (error) {
      console.error('Error fetching user data:', error);
      toast.error('Failed to load profile');
    }
  };

  const fetchRecentLectures = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('lectures')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(3);

      if (error) throw error;

      setLectures(data || []);
    } catch (error) {
      console.error('Error fetching lectures:', error);
      toast.error('Failed to load recent lectures');
    } finally {
      setIsLoading(false);
    }
  };

  const generateAIInsights = async () => {
    try {
      if (lectures.length > 0) {
        // Generate insights based on actual lecture content
        const content = lectures.map(l => l.transcript).join('\n\n');
        const prompt = `
          Based on these lecture notes, provide 3 key learning insights.
          Keep each insight under 100 characters.
          Focus on practical study tips and patterns noticed.
          
          Content: ${content}
        `;
        
        const response = await generateFeynmanExplanation(prompt);
        const generatedInsights = response.split('\n').filter(Boolean);
        setInsights(generatedInsights);
      } else {
        // For new users, show random default insights
        const randomInsights = [...defaultInsights]
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        setInsights(randomInsights);
      }
    } catch (error) {
      console.error('Error generating insights:', error);
      setInsights(defaultInsights.slice(0, 3));
    }
  };

  const handleUpdateProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('user_profiles')
        .update(editForm)
        .eq('user_id', user.id);

      if (error) throw error;

      setProfile(prev => prev ? { ...prev, ...editForm } : null);
      setIsEditing(false);
      toast.success('Profile updated successfully');
      await fetchUserData();
    } catch (error) {
      console.error('Error updating profile:', error);
      toast.error('Failed to update profile');
    }
  };

  const stats = [
    { label: 'Total Lectures', value: lectures.length.toString(), icon: BookOpen },
    { label: 'Study Hours', value: Math.round(lectures.reduce((acc, l) => acc + (l.transcript?.length || 0) / 1000, 0)).toString(), icon: Clock },
    { label: 'Points', value: profile?.points?.toString() || '0', icon: Brain },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        {profile && (
          <button
            onClick={() => setIsEditing(!isEditing)}
            className="flex items-center space-x-2 px-4 py-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/50 rounded-lg transition-colors"
          >
            <Edit2 size={20} />
            <span>{isEditing ? 'Cancel' : 'Edit Profile'}</span>
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Edit Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={editForm.full_name}
                onChange={(e) => setEditForm(prev => ({ ...prev, full_name: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Education Level
              </label>
              <select
                value={editForm.education_level}
                onChange={(e) => setEditForm(prev => ({ ...prev, education_level: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="">Select Level</option>
                <option value="high_school">High School</option>
                <option value="undergraduate">Undergraduate</option>
                <option value="graduate">Graduate</option>
                <option value="phd">PhD</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Country
              </label>
              <input
                type="text"
                value={editForm.country}
                onChange={(e) => setEditForm(prev => ({ ...prev, country: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                State/Province
              </label>
              <input
                type="text"
                value={editForm.state}
                onChange={(e) => setEditForm(prev => ({ ...prev, state: e.target.value }))}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end space-x-4 mt-6">
            <button
              onClick={() => setIsEditing(false)}
              className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleUpdateProfile}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              Save Changes
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stats.map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{label}</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
                </div>
                <div className="p-3 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg">
                  <Icon className="text-white" size={24} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">Recent Lectures</h2>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : lectures.length > 0 ? (
            <div className="space-y-4">
              {lectures.map((lecture) => (
                <Link
                  key={lecture.id}
                  to={`/lectures/${lecture.id}`}
                  className="flex items-center space-x-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                >
                  <BookOpen className="text-blue-600 dark:text-blue-400" size={24} />
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">{lecture.title}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">
                      {new Date(lecture.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-600 dark:text-gray-400">No lectures yet</p>
              <Link
                to="/lectures/record"
                className="mt-4 inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 transition-opacity"
              >
                <BookOpen size={20} />
                <span>Record Your First Lecture</span>
              </Link>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm">
          <h2 className="text-lg font-semibold mb-4 text-gray-900 dark:text-white">AI Insights</h2>
          <div className="space-y-4">
            {insights.map((insight, i) => (
              <div key={i} className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center space-x-2 mb-2">
                  <Brain className="text-indigo-600 dark:text-indigo-400" size={20} />
                  <p className="font-medium text-gray-900 dark:text-white">Key Insight {i + 1}</p>
                </div>
                <p className="text-gray-600 dark:text-gray-300">{insight}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}