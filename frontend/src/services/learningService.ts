import {
  mockAchievements,
  mockModules,
  mockRecentActivity,
  mockSubjects,
  mockTopics,
  mockUserProfile,
} from '@/data/mockData';
import type { AchievementBadge, ActivityItem, ModuleItem, Subject, TopicItem, UserProfile } from '@/types';

export interface DashboardSummary {
  user: UserProfile;
  subjects: Subject[];
  achievements: AchievementBadge[];
  recentActivity: ActivityItem[];
  continueTopic: TopicItem;
}

const delay = (ms = 80) => new Promise((resolve) => setTimeout(resolve, ms));

export const learningService = {
  async getDashboardSummary(): Promise<DashboardSummary> {
    await delay(80);
    return {
      user: mockUserProfile,
      subjects: mockSubjects,
      achievements: mockAchievements,
      recentActivity: mockRecentActivity,
      continueTopic: mockTopics[0],
    };
  },

  async listSubjects(): Promise<Subject[]> {
    await delay(80);
    return mockSubjects;
  },

  async getSubjectById(subjectId: string): Promise<Subject | undefined> {
    await delay(60);
    return mockSubjects.find((subject) => subject.id === subjectId);
  },

  async listModulesBySubject(subjectId: string): Promise<ModuleItem[]> {
    await delay(60);
    return mockModules.filter((mod) => mod.subjectId === subjectId);
  },

  async getTopicById(topicId: string): Promise<TopicItem | undefined> {
    await delay(60);
    return mockTopics.find((topic) => topic.id === topicId);
  },
};
