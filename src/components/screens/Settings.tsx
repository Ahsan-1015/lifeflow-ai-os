'use client';

import { useState, useRef, useEffect } from 'react';
import { useStore } from '@/lib/store';
import { motion } from 'framer-motion';
import { useTheme } from 'next-themes';
import { Moon, Sun, Monitor, Bell, Brain, Calendar, LogOut, User, Shield, HelpCircle, Info, Camera, Loader2, Check, X, Pencil, Clock, Target, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export function Settings() {
  const { user, updateSettings, logout, setUser } = useStore();
  const { theme, setTheme } = useTheme();
  const settings = user?.settings;
  
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(user?.avatar || null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user) {
      setEditName(user.name || '');
      setAvatarPreview(user.avatar || null);
    }
  }, [user]);

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.id) return;
      try {
        const response = await fetch(`/api/profile?userId=${user.id}`);
        const data = await response.json();
        if (data.profile?.avatar_url && data.profile.avatar_url !== user.avatar) {
          setUser({ ...user, avatar: data.profile.avatar_url });
          setAvatarPreview(data.profile.avatar_url);
        }
      } catch (err) {
        console.error('Failed to fetch profile:', err);
      }
    };
    fetchProfile();
  }, [user?.id]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setUploadMessage({ type: 'error', text: 'Image must be less than 5MB' });
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.id) return;
    
    setIsUploading(true);
    setUploadMessage(null);
    
    try {
      const formData = new FormData();
      formData.append('userId', user.id);
      formData.append('name', editName);
      formData.append('email', user.email);
      if (selectedFile) {
        formData.append('avatar', selectedFile);
      }

      const response = await fetch('/api/profile', {
        method: 'PUT',
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to update profile');
      }

      setUser({
        ...user,
        name: editName,
        avatar: result.avatarUrl || user.avatar,
      });

      setUploadMessage({ type: 'success', text: 'Profile updated successfully!' });
      setIsEditing(false);
      setSelectedFile(null);
    } catch (err: any) {
      setUploadMessage({ type: 'error', text: err.message || 'Failed to update profile' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditName(user?.name || '');
    setAvatarPreview(user?.avatar || null);
    setSelectedFile(null);
    setUploadMessage(null);
  };

  return (
    <div className="space-y-6 max-w-3xl pb-10">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Customize your LifeFlow AI experience</p>
      </div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-[18px] border border-border p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2"><User className="h-5 w-5 text-primary" />Profile</h2>
          {!isEditing && (
            <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)} className="gap-1">
              <Pencil className="h-4 w-4" />
              Edit
            </Button>
          )}
        </div>
        
        {uploadMessage && (
          <div className={cn(
            "mb-4 p-3 rounded-xl text-sm flex items-center gap-2",
            uploadMessage.type === 'success' ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
          )}>
            {uploadMessage.type === 'success' ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
            {uploadMessage.text}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="relative group">
            {avatarPreview ? (
              <img 
                src={avatarPreview} 
                alt="Avatar" 
                className="h-24 w-24 rounded-2xl object-cover border-2 border-border"
              />
            ) : (
              <div className="h-24 w-24 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white text-3xl font-bold">
                {user?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
            )}
            {isEditing && (
              <>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute inset-0 bg-black/50 rounded-2xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <Camera className="h-6 w-6 text-white" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </>
            )}
          </div>

          <div className="flex-1 space-y-4 w-full">
            {isEditing ? (
              <>
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Name</Label>
                  <Input 
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Your name"
                    className="rounded-xl"
                  />
                </div>
                <div>
                  <Label className="text-sm text-muted-foreground mb-1 block">Email</Label>
                  <Input 
                    value={user?.email || ''}
                    disabled
                    className="rounded-xl bg-muted"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={handleSaveProfile} 
                    disabled={isUploading}
                    className="rounded-xl"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check className="h-4 w-4 mr-2" />
                        Save Changes
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={handleCancelEdit} className="rounded-xl">
                    Cancel
                  </Button>
                </div>
              </>
            ) : (
              <div>
                <p className="font-semibold text-lg">{user?.name || 'User'}</p>
                <p className="text-muted-foreground">{user?.email || 'user@example.com'}</p>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-[18px] border border-border p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2">
          {theme === 'dark' ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-primary" />}
          Appearance
        </h2>
        <div className="space-y-4">
          <div>
            <Label className="text-sm text-muted-foreground mb-3 block">Theme</Label>
            <div className="flex gap-2">
              {[
                { value: 'light', label: 'Light', icon: Sun },
                { value: 'dark', label: 'Dark', icon: Moon },
                { value: 'system', label: 'System', icon: Monitor },
              ].map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    onClick={() => { setTheme(option.value); updateSettings({ theme: option.value as 'light' | 'dark' | 'system' }); }}
                    className={cn(
                      'flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl border transition-colors',
                      theme === option.value ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="font-medium">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-[18px] border border-border p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Bell className="h-5 w-5 text-primary" />Notifications & Reminders</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div><p className="font-medium">Push Notifications</p><p className="text-sm text-muted-foreground">Get notified about tasks and habits</p></div>
            <Switch checked={settings?.notifications ?? true} onCheckedChange={(checked) => updateSettings({ notifications: checked })} />
          </div>
          <div className="flex items-center justify-between">
            <div><p className="font-medium">Daily Reminder</p><p className="text-sm text-muted-foreground">Morning reminder to check your plan</p></div>
            <Input type="time" value={settings?.reminderTime || '09:00'} onChange={(e) => updateSettings({ reminderTime: e.target.value })} className="w-32 rounded-xl" />
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card rounded-[18px] border border-border p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Brain className="h-5 w-5 text-primary" />AI Features</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div><p className="font-medium">AI Suggestions</p><p className="text-sm text-muted-foreground">Get smart task and habit suggestions</p></div>
            <Switch checked={settings?.aiSuggestions ?? true} onCheckedChange={(checked) => updateSettings({ aiSuggestions: checked })} />
          </div>
          <div className="flex items-center justify-between">
            <div><p className="font-medium">Voice Assistant</p><p className="text-sm text-muted-foreground">Enable voice commands</p></div>
            <Switch checked={settings?.voiceAssistant ?? true} onCheckedChange={(checked) => updateSettings({ voiceAssistant: checked })} />
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="bg-card rounded-[18px] border border-border p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" />Planner Preferences</h2>
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground flex items-center gap-2">
                <Clock className="h-4 w-4" /> Preferred Start Time
              </Label>
              <Input
                type="time"
                value={settings?.preferredStartTime || '09:00'}
                onChange={(e) => updateSettings({ preferredStartTime: e.target.value })}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground flex items-center gap-2">
                <Target className="h-4 w-4" /> Default Duration (min)
              </Label>
              <Input
                type="number"
                value={settings?.defaultTaskDuration || 45}
                onChange={(e) => updateSettings({ defaultTaskDuration: parseInt(e.target.value) })}
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground flex items-center gap-2">
                <RefreshCw className="h-4 w-4" /> Buffer Gap (min)
              </Label>
              <Input
                type="number"
                value={settings?.timeSlotGap || 15}
                onChange={(e) => updateSettings({ timeSlotGap: parseInt(e.target.value) })}
                className="rounded-xl"
              />
            </div>
          </div>

          <div>
            <Label className="text-sm text-muted-foreground mb-3 block">Week Starts On</Label>
            <div className="flex gap-2">
              {[{ value: 'monday', label: 'Monday' }, { value: 'sunday', label: 'Sunday' }].map((option) => (
                <button
                  key={option.value}
                  onClick={() => updateSettings({ weekStartsOn: option.value as 'monday' | 'sunday' })}
                  className={cn('flex-1 py-2 px-4 rounded-xl border transition-colors', settings?.weekStartsOn === option.value ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted')}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="bg-card rounded-[18px] border border-border p-5">
        <h2 className="font-semibold mb-4 flex items-center gap-2"><HelpCircle className="h-5 w-5 text-primary" />Support</h2>
        <div className="space-y-2">
          <Button variant="ghost" className="w-full justify-start"><HelpCircle className="h-4 w-4 mr-2" />Help Center</Button>
          <Button variant="ghost" className="w-full justify-start"><Shield className="h-4 w-4 mr-2" />Privacy Policy</Button>
          <Button variant="ghost" className="w-full justify-start"><Info className="h-4 w-4 mr-2" />About LifeFlow AI</Button>
        </div>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <Button variant="destructive" onClick={logout} className="w-full h-12 rounded-xl"><LogOut className="h-4 w-4 mr-2" />Sign Out</Button>
      </motion.div>

      <p className="text-center text-sm text-muted-foreground pb-4">LifeFlow AI v1.0.0</p>
    </div>
  );
}
