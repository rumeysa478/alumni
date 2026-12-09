/**
 * @file src/services/cvParser.service.d.ts
 * @description PDF CV ayrıştırma servisi (CvParserService) TypeScript tanımları
 */

export interface ParsedEducation {
  id: string;
  institution: string;
  degree: string;
  department: string;
  startYear: number | null;
  endYear: number | null;
  gpa?: string | null;
}

export interface ParsedExperience {
  id: string;
  company: string;
  position: string;
  startDate: string;
  endDate: string;
  description?: string | null;
}

export interface ParsedCvSuggestions {
  fullName: string | null;
  department: string | null;
  graduationYear: number | null;
  linkedinUrl: string | null;
  currentCompany: string | null;
  currentPosition: string | null;
  bio: string | null;
  skills: string[];
  educations: ParsedEducation[];
  experiences: ParsedExperience[];
  extractedTextLength: number;
  parserEngine: 'heuristic' | 'gemini+heuristic';
}

export declare class CvParserService {
  static extractTextFromPdfBuffer(buffer: Buffer): Promise<string>;
  static parseResumeText(rawText: string): ParsedCvSuggestions;
  static parseResumeBuffer(buffer: Buffer): Promise<ParsedCvSuggestions>;
}

export declare const cvParserService: typeof CvParserService;
export default CvParserService;
