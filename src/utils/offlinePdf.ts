import { Alert, Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Haptics from 'expo-haptics';
import { localReadRepo } from '../offline/readRepo';
import { secureStorage } from '../services/secureStorage';
import { AuthUser } from '../types';

function escapeHtml(val: unknown): string {
  const s = val == null ? '' : String(val);
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function wrapHtmlDocument(title: string, subtitle: string, bodyHtml: string): string {
  const generatedAt = new Date().toLocaleString();
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      margin: 24px;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      border-bottom: 2px solid #0a4b32;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
    }
    .brand { font-size: 11px; font-weight: 700; color: #0a4b32; text-transform: uppercase; letter-spacing: 0.6px; }
    h1 { font-size: 18px; margin: 4px 0 2px; color: #0f172a; }
    .subtitle { font-size: 12px; color: #475569; margin: 0; }
    .meta-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
      margin-bottom: 16px;
    }
    .meta-item { min-width: 140px; }
    .meta-label { font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; }
    .meta-value { font-size: 12px; font-weight: 700; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #0a4b32; color: #ffffff; font-weight: 700; font-size: 11px; }
    tr:nth-child(even) td { background: #f8fafc; }
    .num { text-align: right; }
    .center { text-align: center; }
    .pass { color: #15803d; font-weight: 700; }
    .fail { color: #b91c1c; font-weight: 700; }
    .footer {
      margin-top: 20px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-size: 10px;
      color: #64748b;
      display: flex;
      justify-content: space-between;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">BDEduNova • Offline Academic Report</div>
      <h1>${escapeHtml(title)}</h1>
      <p class="subtitle">${escapeHtml(subtitle)}</p>
    </div>
    <div style="text-align:right;font-size:10px;color:#64748b;">
      Generated: ${escapeHtml(generatedAt)}
    </div>
  </div>
  ${bodyHtml}
  <div class="footer">
    <span>Generated offline from local device cache</span>
    <span>BDEduNova</span>
  </div>
</body>
</html>`;
}

async function printAndShareHtml(html: string, title: string): Promise<void> {
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});

  const isAvailable = await Sharing.isAvailableAsync();
  if (isAvailable && uri) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: title,
      UTI: 'com.adobe.pdf',
    });
  } else {
    Alert.alert('PDF Generated', `Saved to ${uri}`);
  }
}

/**
 * 1. Teacher Exam Result Sheet PDF (full class table)
 */
export async function generateTeacherExamResultPdf(
  examId: string,
  title = 'Exam_Result_Sheet'
): Promise<void> {
  const detail = await localReadRepo.getTeacherResultDetails(examId);
  if (!detail) {
    Alert.alert('No Local Data', 'Exam details are not cached offline yet.');
    return;
  }

  const { exam, students } = detail;
  const passMarks = exam.passMarks ?? Math.round(exam.totalMarks * 0.4);
  let passedCount = 0;
  let failedCount = 0;
  let marksSum = 0;
  let enteredCount = 0;

  const rowsHtml = students
    .map((s, idx) => {
      const m = s.marksEntry;
      const pct =
        m?.percentage ??
        (exam.totalMarks > 0 && m ? Math.round((m.obtainedMarks / exam.totalMarks) * 100) : 0);
      const passed = m ? m.obtainedMarks >= passMarks : false;
      if (m) {
        enteredCount += 1;
        marksSum += m.obtainedMarks;
        if (passed) passedCount += 1;
        else failedCount += 1;
      }
      return `<tr>
        <td class="center">${idx + 1}</td>
        <td>${escapeHtml(s.rollNo)}</td>
        <td>${escapeHtml(s.name)}</td>
        <td class="num">${m ? escapeHtml(m.obtainedMarks) : '-'} / ${escapeHtml(exam.totalMarks)}</td>
        <td class="num">${m ? `${pct}%` : '-'}</td>
        <td class="center">${escapeHtml(m?.grade || '-')}</td>
        <td class="num">${m?.gradePoint != null ? m.gradePoint.toFixed(2) : '-'}</td>
        <td class="center ${m ? (passed ? 'pass' : 'fail') : ''}">${m ? (passed ? 'PASS' : 'FAIL') : 'PENDING'}</td>
      </tr>`;
    })
    .join('');

  const passRate = enteredCount > 0 ? Math.round((passedCount / enteredCount) * 100) : 0;
  const averageMarks = enteredCount > 0 ? (marksSum / enteredCount).toFixed(1) : '0';

  const bodyHtml = `
    <div class="meta-grid">
      <div class="meta-item"><div class="meta-label">Subject</div><div class="meta-value">${escapeHtml(exam.subject.name)} (${escapeHtml(exam.subject.code)})</div></div>
      <div class="meta-item"><div class="meta-label">Semester / Shift</div><div class="meta-value">Sem ${escapeHtml(exam.semester)} • ${escapeHtml(exam.shift)}</div></div>
      <div class="meta-item"><div class="meta-label">Total / Pass Marks</div><div class="meta-value">${escapeHtml(exam.totalMarks)} / ${escapeHtml(passMarks)}</div></div>
      <div class="meta-item"><div class="meta-label">Status</div><div class="meta-value">${escapeHtml(exam.status)}</div></div>
      <div class="meta-item"><div class="meta-label">Pass Rate</div><div class="meta-value">${passRate}% (${passedCount} Passed, ${failedCount} Failed)</div></div>
      <div class="meta-item"><div class="meta-label">Average Marks</div><div class="meta-value">${averageMarks}</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th class="center">#</th>
          <th>Roll No</th>
          <th>Student Name</th>
          <th class="num">Marks</th>
          <th class="num">%</th>
          <th class="center">Grade</th>
          <th class="num">GPA</th>
          <th class="center">Result</th>
        </tr>
      </thead>
      <tbody>${rowsHtml || '<tr><td colspan="8" class="center">No student marks recorded</td></tr>'}</tbody>
    </table>`;

  const html = wrapHtmlDocument(
    exam.name || 'Exam Result Sheet',
    `${exam.subject.code} • ${exam.subject.name}`,
    bodyHtml
  );
  await printAndShareHtml(html, title);
}

/**
 * 2. Teacher Single Student Marksheet PDF
 */
export async function generateTeacherStudentMarksheetPdf(
  examId: string,
  studentId: string,
  title = 'Student_Marksheet'
): Promise<void> {
  const detail = await localReadRepo.getTeacherResultDetails(examId);
  const student = detail?.students.find((s) => s.studentId === studentId);
  if (!detail || !student) {
    Alert.alert('No Local Data', 'Student marksheet is not cached offline.');
    return;
  }

  const { exam } = detail;
  const passMarks = exam.passMarks ?? Math.round(exam.totalMarks * 0.4);
  const m = student.marksEntry;
  const passed = m ? m.obtainedMarks >= passMarks : false;
  const bodyHtml = `
    <div class="meta-grid">
      <div class="meta-item"><div class="meta-label">Student Name</div><div class="meta-value">${escapeHtml(student.name)}</div></div>
      <div class="meta-item"><div class="meta-label">Roll No</div><div class="meta-value">${escapeHtml(student.rollNo)}</div></div>
      <div class="meta-item"><div class="meta-label">Semester</div><div class="meta-value">Semester ${escapeHtml(exam.semester)}</div></div>
      <div class="meta-item"><div class="meta-label">Exam</div><div class="meta-value">${escapeHtml(exam.name)} (${escapeHtml(exam.examType)})</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Subject</th>
          <th class="num">Total Marks</th>
          <th class="num">Pass Marks</th>
          <th class="num">Obtained</th>
          <th class="num">Percentage</th>
          <th class="center">Grade</th>
          <th class="num">GPA</th>
          <th class="center">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>${escapeHtml(exam.subject.name)} (${escapeHtml(exam.subject.code)})</td>
          <td class="num">${escapeHtml(exam.totalMarks)}</td>
          <td class="num">${escapeHtml(passMarks)}</td>
          <td class="num">${m ? escapeHtml(m.obtainedMarks) : '-'}</td>
          <td class="num">${m?.percentage != null ? `${m.percentage}%` : '-'}</td>
          <td class="center">${escapeHtml(m?.grade || '-')}</td>
          <td class="num">${m?.gradePoint != null ? m.gradePoint.toFixed(2) : '-'}</td>
          <td class="center ${passed ? 'pass' : 'fail'}">${m ? (passed ? 'PASS' : 'FAIL') : 'PENDING'}</td>
        </tr>
      </tbody>
    </table>`;

  const html = wrapHtmlDocument('Student Marksheet', `${student.name} (${student.rollNo})`, bodyHtml);
  await printAndShareHtml(html, title);
}

/**
 * 3. Teacher Attendance Register PDF
 */
export async function generateTeacherAttendanceRegisterPdf(
  subjectId: string,
  semester?: number,
  title = 'Attendance_Register'
): Promise<void> {
  const reg = await localReadRepo.getAttendanceRegister(subjectId, semester);
  const sessions = reg.sessions || [];
  const dateHeaders = sessions
    .map((s) => `<th class="center">${escapeHtml(s.dateStr.slice(5, 10))}</th>`)
    .join('');

  const rowsHtml = reg.students
    .map((st, idx) => {
      const cells = sessions
        .map((sess) => {
          const code = st.attendanceMap?.[sess.id] || '-';
          const cls = code === 'P' ? 'pass' : code === 'A' ? 'fail' : '';
          return `<td class="center ${cls}">${escapeHtml(code)}</td>`;
        })
        .join('');
      return `<tr>
        <td class="center">${idx + 1}</td>
        <td>${escapeHtml(st.rollNo)}</td>
        <td>${escapeHtml(st.name)}</td>
        ${cells}
        <td class="num">${st.totalPresent}</td>
        <td class="num">${st.totalAbsent}</td>
        <td class="num">${st.percentage}%</td>
      </tr>`;
    })
    .join('');

  const bodyHtml = `
    <div class="meta-grid">
      <div class="meta-item"><div class="meta-label">Subject</div><div class="meta-value">${escapeHtml(reg.subjectName)} (${escapeHtml(reg.subjectCode)})</div></div>
      <div class="meta-item"><div class="meta-label">Semester / Shift</div><div class="meta-value">Sem ${escapeHtml(reg.semester)} • ${escapeHtml(reg.shift)}</div></div>
      <div class="meta-item"><div class="meta-label">Total Classes Held</div><div class="meta-value">${escapeHtml(reg.totalHeld ?? sessions.length)}</div></div>
      <div class="meta-item"><div class="meta-label">Average Attendance</div><div class="meta-value">${escapeHtml(reg.summary?.averageAttendanceRate ?? 0)}%</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th class="center">#</th>
          <th>Roll</th>
          <th>Student Name</th>
          ${dateHeaders}
          <th class="num">P</th>
          <th class="num">A</th>
          <th class="num">%</th>
        </tr>
      </thead>
      <tbody>${rowsHtml || '<tr><td colspan="6" class="center">No attendance sessions recorded</td></tr>'}</tbody>
    </table>`;

  const html = wrapHtmlDocument(
    'Attendance Register',
    `${reg.subjectCode} • ${reg.subjectName} (Sem ${reg.semester})`,
    bodyHtml
  );
  await printAndShareHtml(html, title);
}

/**
 * 4. Teacher Subject Master Overview PDF
 */
export async function generateTeacherMasterOverviewPdf(
  subjectId: string,
  semester?: number,
  title = 'Subject_Master_Overview'
): Promise<void> {
  const data = await localReadRepo.getMasterSubjectOverview(subjectId, semester);
  const rowsHtml = data.students
    .map(
      (st) => `<tr>
        <td class="center">${st.sl}</td>
        <td>${escapeHtml(st.rollNo)}</td>
        <td>${escapeHtml(st.studentName)}</td>
        <td class="num">${st.totalPresent}/${st.totalClassesHeld} (${st.attendancePercentage}%)</td>
        <td class="num">${st.totalMarksObtained}/${st.totalMaxMarks}</td>
        <td class="num">${st.overallPercentage}%</td>
        <td class="center">${escapeHtml(st.overallGrade)}</td>
      </tr>`
    )
    .join('');

  const bodyHtml = `
    <div class="meta-grid">
      <div class="meta-item"><div class="meta-label">Subject</div><div class="meta-value">${escapeHtml(data.subjectName)} (${escapeHtml(data.subjectCode)})</div></div>
      <div class="meta-item"><div class="meta-label">Semester</div><div class="meta-value">Sem ${escapeHtml(data.semester)}</div></div>
      <div class="meta-item"><div class="meta-label">Avg Attendance</div><div class="meta-value">${data.classAvgAttendance}%</div></div>
      <div class="meta-item"><div class="meta-label">Avg Marks</div><div class="meta-value">${data.classAvgMarksPct}%</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th class="center">#</th>
          <th>Roll</th>
          <th>Student Name</th>
          <th class="num">Attendance</th>
          <th class="num">Total Marks</th>
          <th class="num">Overall %</th>
          <th class="center">Grade</th>
        </tr>
      </thead>
      <tbody>${rowsHtml || '<tr><td colspan="7" class="center">No student data available</td></tr>'}</tbody>
    </table>`;

  const html = wrapHtmlDocument(
    'Subject Master Overview',
    `${data.subjectCode} • ${data.subjectName}`,
    bodyHtml
  );
  await printAndShareHtml(html, title);
}

/**
 * 5. Student Academic Result / Transcript PDF
 */
export async function generateStudentResultPdf(
  examId?: string,
  title = 'Student_Academic_Result'
): Promise<void> {
  const user = await secureStorage.getUser<AuthUser>();
  const studentId = user?.studentProfile?.id;
  if (!studentId) {
    Alert.alert('No Student Profile', 'Student profile is not available offline.');
    return;
  }

  if (examId) {
    const detail = await localReadRepo.getStudentResultDetails(studentId, examId);
    if (!detail) {
      Alert.alert('No Local Data', 'Result details are not cached offline.');
      return;
    }
    const bodyHtml = `
      <div class="meta-grid">
        <div class="meta-item"><div class="meta-label">Student</div><div class="meta-value">${escapeHtml(user?.name)} (${escapeHtml(user?.studentProfile?.rollNo)})</div></div>
        <div class="meta-item"><div class="meta-label">Exam</div><div class="meta-value">${escapeHtml(detail.examName)} (${escapeHtml(detail.examType)})</div></div>
        <div class="meta-item"><div class="meta-label">Semester</div><div class="meta-value">Semester ${escapeHtml(detail.semester)}</div></div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Subject</th>
            <th class="num">Obtained / Total</th>
            <th class="num">Percentage</th>
            <th class="center">Grade</th>
            <th class="num">GPA</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${escapeHtml(detail.subject.name)} (${escapeHtml(detail.subject.code)})</td>
            <td class="num">${escapeHtml(detail.obtainedMarks)} / ${escapeHtml(detail.totalMarks)}</td>
            <td class="num">${escapeHtml(detail.percentage)}%</td>
            <td class="center">${escapeHtml(detail.grade)}</td>
            <td class="num">${detail.gradePoint.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>`;
    const html = wrapHtmlDocument(detail.examName, `${detail.subject.code} • ${detail.subject.name}`, bodyHtml);
    await printAndShareHtml(html, title);
    return;
  }

  const resData = await localReadRepo.getStudentResults(studentId);
  const rowsHtml = resData.results
    .map(
      (r, idx) => `<tr>
        <td class="center">${idx + 1}</td>
        <td>${escapeHtml(r.examName)}</td>
        <td>${escapeHtml(r.subject.name)} (${escapeHtml(r.subject.code)})</td>
        <td class="num">${escapeHtml(r.obtainedMarks)} / ${escapeHtml(r.totalMarks)}</td>
        <td class="num">${escapeHtml(r.percentage)}%</td>
        <td class="center">${escapeHtml(r.grade)}</td>
        <td class="num">${r.gradePoint.toFixed(2)}</td>
      </tr>`
    )
    .join('');

  const bodyHtml = `
    <div class="meta-grid">
      <div class="meta-item"><div class="meta-label">Student</div><div class="meta-value">${escapeHtml(resData.student.name || user?.name)}</div></div>
      <div class="meta-item"><div class="meta-label">Roll No</div><div class="meta-value">${escapeHtml(resData.student.rollNo)}</div></div>
      <div class="meta-item"><div class="meta-label">Semester</div><div class="meta-value">Sem ${escapeHtml(resData.student.semester)}</div></div>
      <div class="meta-item"><div class="meta-label">GPA</div><div class="meta-value">${(resData.stats?.gpa ?? 0).toFixed(2)}</div></div>
    </div>
    <table>
      <thead>
        <tr>
          <th class="center">#</th>
          <th>Exam</th>
          <th>Subject</th>
          <th class="num">Marks</th>
          <th class="num">%</th>
          <th class="center">Grade</th>
          <th class="num">GPA</th>
        </tr>
      </thead>
      <tbody>${rowsHtml || '<tr><td colspan="7" class="center">No published results cached</td></tr>'}</tbody>
    </table>`;

  const html = wrapHtmlDocument('Academic Transcript', `Roll: ${resData.student.rollNo}`, bodyHtml);
  await printAndShareHtml(html, title);
}

/**
 * Matches an API PDF URL and generates the corresponding offline PDF from local SQLite.
 */
export async function tryGenerateOfflinePdfFromUrl(url: string, title = 'BDEduNova_Document'): Promise<boolean> {
  try {
    const parsed = new URL(url, 'https://edunova.local');
    const path = parsed.pathname;

    // 1. Teacher Exam Result PDF: /dashboard/teacher/results/:examId/pdf
    const teacherResultMatch = path.match(/\/dashboard\/teacher\/results\/([^/]+)\/pdf/);
    if (teacherResultMatch) {
      await generateTeacherExamResultPdf(teacherResultMatch[1], title);
      return true;
    }

    // 2. Teacher Attendance Register PDF: /dashboard/teacher/attendance/register/pdf?subjectId=...&semester=...
    if (path.includes('/dashboard/teacher/attendance/register/pdf')) {
      const subjectId = parsed.searchParams.get('subjectId') || '';
      const semParam = parsed.searchParams.get('semester');
      const semester = semParam ? Number(semParam) : undefined;
      if (subjectId) {
        await generateTeacherAttendanceRegisterPdf(subjectId, semester, title);
        return true;
      }
    }

    // 3. Teacher Subject Master Overview PDF: /dashboard/teacher/marks/subject-overview/pdf?subjectId=...&semester=...
    if (path.includes('/dashboard/teacher/marks/subject-overview/pdf')) {
      const subjectId = parsed.searchParams.get('subjectId') || '';
      const semParam = parsed.searchParams.get('semester');
      const semester = semParam ? Number(semParam) : undefined;
      if (subjectId) {
        await generateTeacherMasterOverviewPdf(subjectId, semester, title);
        return true;
      }
    }

    // 4. Student Result PDF: /dashboard/student/results/:examId/pdf
    const studentResultMatch = path.match(/\/dashboard\/student\/results\/([^/]+)\/pdf/);
    if (studentResultMatch) {
      await generateStudentResultPdf(studentResultMatch[1], title);
      return true;
    }

    // 5. Student Transcript PDF
    if (path.includes('/dashboard/student/results')) {
      await generateStudentResultPdf(undefined, title);
      return true;
    }
  } catch (err) {
    console.warn('[OfflinePDF] Failed to generate offline PDF:', err);
  }
  return false;
}
