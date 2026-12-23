import { createContext, useContext, useState, useEffect } from 'react';
import { workspaceService } from '../services/workspaceService';
import { taskService } from '../services/taskService';
import { prospectService } from '../services/prospectService';
import { lessonService } from '../services/lessonService';
import { announcementService } from '../services/announcementService';
import { goalService } from '../services/goalService';
import { noteService } from '../services/noteService';

const WorkspaceDataContext = createContext(null);

export const WorkspaceDataProvider = ({ workspaceId, currentUserId, children }) => {
  const [workspace, setWorkspace] = useState(null);
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [workspaceError, setWorkspaceError] = useState(null);

  const [teamMembers, setTeamMembers] = useState([]);
  const [teamLoading, setTeamLoading] = useState(true);

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);

  const [prospects, setProspects] = useState([]);
  const [prospectsLoading, setProspectsLoading] = useState(true);

  const [lessons, setLessons] = useState([]);
  const [lessonsLoading, setLessonsLoading] = useState(true);

  const [announcements, setAnnouncements] = useState([]);
  const [announcementsLoading, setAnnouncementsLoading] = useState(true);

  const [goals, setGoals] = useState([]);
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    if (!workspaceId) return;

    const unsubWorkspace = workspaceService.subscribeWorkspace(workspaceId, (ws) => {
      if (ws) {
        setWorkspace(ws);
        setWorkspaceError(null);
      } else {
        setWorkspace(null);
        setWorkspaceError('Workspace not found or has been deleted');
      }
      setWorkspaceLoading(false);
    });

    const unsubTeam = workspaceService.subscribeWorkspaceTeam(workspaceId, (data) => {
      setTeamMembers(data || []);
      setTeamLoading(false);
    });

    const unsubTasks = taskService.subscribeTasks(workspaceId, (data) => {
      setTasks(data || []);
      setTasksLoading(false);
    });

    const unsubProspects = prospectService.subscribeProspects(workspaceId, (data) => {
      setProspects(data || []);
      setProspectsLoading(false);
    });

    const unsubLessons = lessonService.subscribeLessons(workspaceId, currentUserId, (data) => {
      setLessons(data || []);
      setLessonsLoading(false);
    });

    const unsubAnnouncements = announcementService.subscribeAnnouncements(workspaceId, (data) => {
      setAnnouncements(data || []);
      setAnnouncementsLoading(false);
    });

    const unsubGoals = currentUserId
      ? goalService.subscribeGoals(workspaceId, currentUserId, (data) => setGoals(data || []))
      : () => {};

    const unsubNotes = currentUserId
      ? noteService.subscribeNotes(workspaceId, currentUserId, (data) => setNotes(data || []))
      : () => {};

    return () => {
      unsubWorkspace();
      unsubTeam();
      unsubTasks();
      unsubProspects();
      unsubLessons();
      unsubAnnouncements();
      unsubGoals();
      unsubNotes();
    };
  }, [workspaceId, currentUserId]);

  const value = {
    workspace,
    workspaceLoading,
    workspaceError,
    teamMembers,
    teamLoading,
    tasks,
    tasksLoading,
    prospects,
    prospectsLoading,
    lessons,
    lessonsLoading,
    announcements,
    announcementsLoading,
    goals,
    notes
  };

  return (
    <WorkspaceDataContext.Provider value={value}>
      {children}
    </WorkspaceDataContext.Provider>
  );
};

export const useWorkspaceData = () => {
  const ctx = useContext(WorkspaceDataContext);
  if (!ctx) {
    throw new Error('useWorkspaceData must be used within a WorkspaceDataProvider');
  }
  return ctx;
};
