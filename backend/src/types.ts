import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  userId: string;
}

export interface User {
  id: string;
  email: string;
  createdAt: number;
}

export interface Signal {
  type: string;
  description: string;
  verified: boolean;
}

export interface Company {
  name: string;
  domain: string;
  industry: string;
  location: string;
  size: string;
  signals: Signal[];
  icpScore?: number;
  rank?: number;
}

export interface Contact {
  name: string;
  title: string;
  email: string;
}

export interface PipelineResult {
  companies: Company[];
  rankings: Company[];
  selectedCompany: Company | null;
  contact: Contact | null;
  emailDraft: string;
}

export interface IcpInput {
  description: string;
  industry: string;
  location: string;
  companySize: string;
  mode: 'auto' | 'manual';
}
