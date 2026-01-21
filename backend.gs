
/**
 * Google Apps Script สำหรับรับข้อมูลแจ้งซ่อม (เวอร์ชัน 4: ปรับปรุงตามคำขอผู้ใช้)
 * คอลัมน์ (A-I): 
 * วันที่, ชื่อ, แผนก, ID, รายละเอียดปัญหา, ประเภท, ความสำคัญ, สรุปงานช่าง, วัสดุ
 */

function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);
    
    // บันทึกข้อมูลลงในแถวใหม่ (คอลัมน์ A ถึง I เท่านั้น)
    sheet.appendRow([
      new Date(),                // คอลัมน์ A: วันที่
      data.fullName,             // คอลัมน์ B: ชื่อ-นามสกุล
      data.department,           // คอลัมน์ C: แผนก
      data.idNumber,             // คอลัมน์ D: เลขประจำตัว
      data.originalText,         // คอลัมน์ E: รายละเอียดปัญหา
      data.Category,             // คอลัมน์ F: ประเภท
      data.Priority,             // คอลัมน์ G: ความสำคัญ (1-5)
      data.Summary,              // คอลัมน์ H: สรุปงานช่าง
      data.Materials_Needed      // คอลัมน์ I: วัสดุ
    ]);
    
    return ContentService.createTextOutput(JSON.stringify({
      "status": "success",
      "message": "Data saved to Google Sheet"
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      "status": "error",
      "message": error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("Maintenance API Version 4 is ready.");
}
