import React, { useState, useEffect } from 'react';
import { Users, Share2, MessageCircle, Brain, X, Check, BookOpen, Tag, User, Search, Plus, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { CreateGroupModal } from '../components/CreateGroupModal';
import { CreateCardModal } from '../components/CreateCardModal';
import { StudyCard } from '../components/StudyCard';
import toast from 'react-hot-toast';
import data from '@emoji-mart/data';
import Picker from '@emoji-mart/react';

interface StudyGroup {
  id: string;
  name: string;
  description: string;
  creator_id: string;
  unique_id: string;
  image_url: string | null;
  created_at: string;
  member_count?: number;
  creator_profile?: {
    full_name: string | null;
  };
}

interface StudyCard {
  id: string;
  category: string;
  question: string;
  answer: string;
  creator_id: string;
}

interface Message {
  id: string;
  content: string;
  user_id: string;
  created_at: string;
  user_name?: string;
  reactions?: { emoji: string; count: number }[];
}

export function Collaborate() {
  const [activeTab, setActiveTab] = useState<'groups' | 'notes' | 'discussions' | 'cards'>('groups');
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [cards, setCards] = useState<StudyCard[]>([]);
  const [currentGroupId, setCurrentGroupId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchGroups();
  }, []);

  const fetchGroups = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // First get the groups
      const { data: groupsData, error: groupsError } = await supabase
        .from('study_groups')
        .select(`
          *,
          creator_profile:user_profiles(full_name)
        `)
        .order('created_at', { ascending: false });

      if (groupsError) throw groupsError;

      if (groupsData) {
        // Get member counts separately to avoid RLS recursion
        const groupsWithCounts = await Promise.all(
          groupsData.map(async (group) => {
            const { count } = await supabase
              .from('group_members')
              .select('*', { count: 'exact', head: true })
              .eq('group_id', group.id);
            
            return {
              ...group,
              member_count: count || 0
            };
          })
        );
        setGroups(groupsWithCounts);
      }
    } catch (error) {
      console.error('Error fetching groups:', error);
      toast.error('Failed to load groups');
    }
  };

  const handleGroupSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a group ID');
      return;
    }

    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data: group, error } = await supabase
        .from('study_groups')
        .select('*')
        .eq('unique_id', searchQuery.trim())
        .single();

      if (error) throw error;
      if (!group) {
        toast.error('No group found with that ID');
        return;
      }

      // Check if user is already a member
      const { data: existingMember } = await supabase
        .from('group_members')
        .select('id')
        .match({ group_id: group.id, user_id: user.id })
        .single();

      if (existingMember) {
        toast.error('You are already a member of this group');
        return;
      }

      // Join the group
      const { error: joinError } = await supabase
        .from('group_members')
        .insert({
          group_id: group.id,
          user_id: user.id,
          role: 'member'
        });

      if (joinError) throw joinError;

      toast.success('Successfully joined the group!');
      await fetchGroups();
    } catch (error) {
      console.error('Error joining group:', error);
      toast.error('Failed to join group');
    } finally {
      setIsLoading(false);
      setSearchQuery('');
    }
  };

  const handleDeleteGroup = async (groupId: string) => {
    try {
      const { error } = await supabase
        .from('study_groups')
        .delete()
        .eq('id', groupId);

      if (error) throw error;

      setGroups(prev => prev.filter(g => g.id !== groupId));
      toast.success('Group deleted successfully');
    } catch (error) {
      console.error('Error deleting group:', error);
      toast.error('Failed to delete group');
    }
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !currentGroupId) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('group_messages')
        .insert({
          group_id: currentGroupId,
          user_id: user.id,
          content: newMessage.trim(),
          type: 'text'
        });

      if (error) throw error;

      setNewMessage('');
      toast.success('Message sent');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('message_reactions')
        .insert({
          message_id: messageId,
          user_id: user.id,
          emoji: emoji
        });

      if (error) throw error;

      toast.success('Reaction added');
    } catch (error) {
      console.error('Error adding reaction:', error);
      toast.error('Failed to add reaction');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Study Room</h1>
        <div className="flex space-x-2">
          {(['groups', 'notes', 'discussions', 'cards'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeTab === tab
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'groups' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Your Study Groups</h2>
            <button
              onClick={() => setShowCreateGroup(true)}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center space-x-2"
            >
              <Plus size={20} />
              <span>Create Group</span>
            </button>
          </div>

          <div className="flex items-center space-x-4">
            <div className="flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Enter group ID to join"
                className="w-full px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white"
              />
            </div>
            <button
              onClick={handleGroupSearch}
              disabled={isLoading}
              className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 transition-opacity flex items-center space-x-2 disabled:opacity-50"
            >
              <Search size={20} />
              <span>{isLoading ? 'Searching...' : 'Join Group'}</span>
            </button>
          </div>

          <div className="grid gap-6">
            {groups.map((group) => (
              <div
                key={group.id}
                className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm hover:shadow-md transition-colors"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center text-white font-medium">
                      {group.name[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {group.name}
                      </h3>
                      <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                        <User size={16} />
                        <span>{group.creator_profile?.full_name || 'Unknown'}</span>
                        <span>•</span>
                        <span>{group.member_count} member{group.member_count !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        setCurrentGroupId(group.id);
                        setActiveTab('discussions');
                      }}
                      className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/50 rounded-lg transition-colors"
                      title="Open Chat"
                    >
                      <MessageCircle size={20} />
                    </button>
                    {group.creator_id === (supabase.auth.getUser()).data?.user?.id && (
                      <button
                        onClick={() => handleDeleteGroup(group.id)}
                        className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/50 rounded-lg transition-colors"
                        title="Delete Group"
                      >
                        <Trash2 size={20} />
                      </button>
                    )}
                  </div>
                </div>

                {group.description && (
                  <p className="mt-4 text-gray-600 dark:text-gray-300">
                    {group.description}
                  </p>
                )}

                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-center space-x-4">
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Group ID: <span className="font-mono">{group.unique_id}</span>
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(group.unique_id);
                        toast.success('Group ID copied to clipboard');
                      }}
                      className="text-blue-600 dark:text-blue-400 hover:underline text-sm"
                    >
                      Copy ID
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {groups.length === 0 && (
              <div className="text-center py-12">
                <Users className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No groups yet</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  Create your first study group to collaborate with others.
                </p>
                <div className="mt-6">
                  <button
                    onClick={() => setShowCreateGroup(true)}
                    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 transition-opacity inline-flex items-center space-x-2"
                  >
                    <Plus size={20} />
                    <span>Create Your First Group</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'discussions' && currentGroupId && (
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
          <div className="h-[calc(100vh-16rem)] flex flex-col">
            <div className="flex-1 overflow-y-auto space-y-4">
              {messages.map((message) => (
                <div key={message.id} className="flex flex-col space-y-2">
                  <div className="flex items-start space-x-3">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center justify-center text-white text-sm">
                        {message.user_name?.[0].toUpperCase()}
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-gray-900 dark:text-white">
                          {message.user_name}
                        </span>
                        <span className="text-xs text-gray-500">
                          {new Date(message.created_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="text-gray-600 dark:text-gray-300 mt-1">{message.content}</p>
                      <div className="flex items-center space-x-2 mt-2">
                        {message.reactions?.map((reaction, index) => (
                          <div
                            key={index}
                            className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-full px-2 py-0.5"
                          >
                            <span>{reaction.emoji}</span>
                            <span className="text-xs text-gray-600 dark:text-gray-300">
                              {reaction.count}
                            </span>
                          </div>
                        ))}
                        <button
                          onClick={() => setShowEmojiPicker(true)}
                          className="text-gray-500 hover:text-gray-700 dark:text-gray-400"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 relative">
              <textarea
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message..."
                className="w-full px-4 py-3 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:text-white resize-none"
                rows={3}
              />
              <div className="absolute bottom-4 right-4 flex items-center space-x-2">
                <button
                  onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                  className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 rounded-lg transition-colors"
                >
                  😊
                </button>
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  Send
                </button>
              </div>
            </div>
          </div>

          {showEmojiPicker && (
            <div className="absolute bottom-20 right-4">
              <Picker
                data={data}
                onEmojiSelect={(emoji: any) => {
                  setNewMessage(prev => prev + emoji.native);
                  setShowEmojiPicker(false);
                }}
                theme="light"
              />
            </div>
          )}
        </div>
      )}

      <CreateGroupModal
        isOpen={showCreateGroup}
        onClose={() => setShowCreateGroup(false)}
        onGroupCreated={() => {
          fetchGroups();
          setShowCreateGroup(false);
        }}
      />

      <CreateCardModal
        isOpen={showCreateCard}
        onClose={() => setShowCreateCard(false)}
        groupId={currentGroupId || ''}
        onCardCreated={() => {
          setShowCreateCard(false);
        }}
      />
    </div>
  );
}