
export enum Category {
  Electrical = 'งานไฟฟ้า',
  Plumbing = 'งานประปา',
  AC = 'งานแอร์',
  Structure = 'งานโครงสร้าง/เฟอร์นิเจอร์',
  Garden = 'งานสวน',
  IT = 'งานคอมพิวเตอร์/IT',
  Cleaning = 'งานทำความสะอาด',
  Security = 'งานความปลอดภัย/กล้องวงจรปิด',
  Other = 'อื่นๆ'
}

export enum Priority {
  Lowest = '1 - ต่ำมาก (รอได้/ความสวยงาม)',
  Low = '2 - ต่ำ (ชำรุดเล็กน้อย)',
  Normal = '3 - ปานกลาง (มาตรฐาน)',
  High = '4 - สูง (มีผลต่อการทำงาน)',
  Critical = '5 - สูงมาก (อันตราย/วิกฤต)'
}

export interface AnalysisResult {
  Category: Category;
  Priority: Priority;
  Summary: string;
  Materials_Needed: string;
  Initial_Advice: string; // New field for AI advice to user
}

export interface ReportEntry extends AnalysisResult {
  id: string;
  originalText: string;
  timestamp: string;
  fullName: string;
  department: string;
  idNumber: string;
  imageUrl?: string; // Data URL or Image Link
}
