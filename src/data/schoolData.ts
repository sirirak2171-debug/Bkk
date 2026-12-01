export interface LandmarkInfo {
  id: string;
  name: string;
  shortLabel: string;
  zone: string;
  floorsLabel: string;
  roofColorName: string;
  markerColor: string;
  description: string;
  /** World position of the floating Thai marker above the building */
  labelPosition: [number, number, number];
  /** Camera look-at target when focused */
  targetPosition: [number, number, number];
  /** Camera position when focused */
  cameraPosition: [number, number, number];
}

export const OVERVIEW_CAMERA = {
  position: [0, 54, 72] as [number, number, number],
  target: [0, 1.5, 2] as [number, number, number],
};

export const LANDMARKS: LandmarkInfo[] = [
  {
    id: 'sign',
    name: 'ป้ายโรงเรียนบ้านเกาะค่าง',
    shortLabel: 'ป้ายโรงเรียน',
    zone: 'ด้านหน้ากึ่งกลาง (ทิศใต้)',
    floorsLabel: 'ป้ายชื่อโรงเรียน',
    roofColorName: 'ป้ายสีน้ำเงิน-ทอง',
    markerColor: '#1d4ed8',
    description:
      'ป้ายชื่อโรงเรียนบ้านเกาะค่าง สังกัด สพป.สงขลา เขต 3 ขนาดใหญ่ตั้งตระหง่านอยู่กึ่งกลางแนวรั้วด้านหน้าโรงเรียน ประดับแนวพุ่มไม้ดอกสีชมพูและไฟส่องป้ายยามค่ำคืน',
    labelPosition: [0, 6.4, 32.3],
    targetPosition: [0, 2.2, 32.3],
    cameraPosition: [0, 9.5, 49],
  },
  {
    id: 'gate',
    name: 'ประตูทางเข้าหลัก',
    shortLabel: 'ประตูทางเข้าหลัก',
    zone: 'ด้านหน้าฝั่งขวา (ทิศใต้)',
    floorsLabel: 'ทางเข้าหลัก',
    roofColorName: 'ซุ้มประตูสีฟ้า-ครีม',
    markerColor: '#e11d48',
    description:
      'ประตูทางเข้าหลักของโรงเรียนบ้านเกาะค่างพร้อมป้อมยามรักษาการณ์ ตั้งอยู่ริมถนนซอยหน้าบ้านเกาะค่างฝั่งขวา เชื่อมตรงเข้าสู่ถนนซีเมนต์หน้าอาคารร่มฤดีและกลุ่มอาคารเรียน',
    labelPosition: [25.4, 7.6, 31.6],
    targetPosition: [25.4, 2.2, 31.6],
    cameraPosition: [25.4, 12, 50],
  },
  {
    id: 'flagpole',
    name: 'สนามหญ้าและเสาธงชาติ',
    shortLabel: 'เสาธงชาติ · สนามหญ้า',
    zone: 'โซนกลางด้านหน้า',
    floorsLabel: 'ลานกิจกรรมกลางแจ้ง',
    roofColorName: 'สนามหญ้าสีเขียวสด',
    markerColor: '#059669',
    description:
      'สนามฟุตบอลหญ้าเขียวขจีพร้อมเส้นขอบสนามสีขาว และเสาธงชาติไทยตั้งตระหง่านอยู่กึ่งกลางลานหน้าอาคารเรียน ใช้จัดกิจกรรมเข้าแถวเคารพธงชาติและกีฬา',
    labelPosition: [0, 13.5, 11.2],
    targetPosition: [0, 4.5, 16],
    cameraPosition: [-12, 16, 36],
  },
  {
    id: 'west_exit',
    name: 'ประตูออกฝั่งซ้าย (ทิศใต้)',
    shortLabel: 'ประตูออกฝั่งซ้าย',
    zone: 'ด้านหน้าฝั่งซ้าย (ทิศใต้)',
    floorsLabel: 'ทางออกฝั่งซ้าย',
    roofColorName: 'เชื่อมถนนซอยหน้าบ้านเกาะค่าง',
    markerColor: '#64748b',
    description:
      'ประตูทางออกฝั่งซ้ายบริเวณด้านหน้าทิศใต้ เชื่อมถนนซอยหน้าบ้านเกาะค่างเข้ากับถนนซีเมนต์ภายในที่วิ่งผ่านหน้าโรงอาหาร อาคารละหมาด อาคารห้องประชุม อาคารสราญสุข อาคารแสงเทียน และอาคารร่มฤดี ไปยังประตูหน้าโรงเรียน',
    labelPosition: [-25.5, 6.4, 31.6],
    targetPosition: [-25.5, 1.8, 31.6],
    cameraPosition: [-25.5, 12, 50],
  },
  {
    id: 'canteen',
    name: 'อาคารโรงอาหาร',
    shortLabel: 'โรงอาหาร',
    zone: 'โซนซ้าย (ทิศตะวันตก)',
    floorsLabel: '1 ชั้น (เปิดโล่ง)',
    roofColorName: 'หลังคาสีน้ำเงิน',
    markerColor: '#16a34a',
    description:
      'โรงอาหารโปร่งโล่งติดแนวถนนซีเมนต์ฝั่งซ้าย ภายในจัดโต๊ะอาหารสำหรับนักเรียนและมุมบริการอาหารกลางวัน สะอาด สะดวก และร่มรื่น',
    labelPosition: [-30.5, 8.2, 6.5],
    targetPosition: [-30.5, 2.2, 6.5],
    cameraPosition: [-10, 13, 21],
  },
  {
    id: 'prayer_hall',
    name: 'อาคารละหมาด',
    shortLabel: 'อาคารละหมาด',
    zone: 'โซนซ้าย (ทิศเหนือของโรงอาหาร)',
    floorsLabel: '1 ชั้น',
    roofColorName: 'หลังคาสีแดง',
    markerColor: '#dc2626',
    description:
      'อาคารละหมาดหลังคาสีแดงโดดเด่น ตั้งอยู่ทางทิศเหนือถัดจากอาคารโรงอาหาร เชื่อมต่อกับถนนซีเมนต์ภายใน บรรยากาศสงบ สะอาด และร่มรื่น',
    labelPosition: [-30.5, 8.2, -7.5],
    targetPosition: [-30.5, 2.0, -7.5],
    cameraPosition: [-12, 12, 4],
  },
  {
    id: 'hall',
    name: 'อาคารห้องประชุม',
    shortLabel: 'ห้องประชุม',
    zone: 'โซนกลาง (ฝั่งซ้าย)',
    floorsLabel: '1 ชั้น',
    roofColorName: 'หลังคาสีน้ำเงิน',
    markerColor: '#2563eb',
    description:
      'หอประชุมอเนกประสงค์หลังคาสีน้ำเงินพร้อมมุขทางเข้าด้านหน้า ใช้จัดประชุมผู้ปกครอง กิจกรรมวันสำคัญทางศาสนาและวัฒนธรรม และงานนิทรรศการวิชาการ',
    labelPosition: [-17, 9.2, 0.5],
    targetPosition: [-17, 2.5, 0.5],
    cameraPosition: [-17, 13, 20.5],
  },
  {
    id: 'saransuk',
    name: 'อาคารเรียนสราญสุข',
    shortLabel: 'อาคารสราญสุข',
    zone: 'โซนกลาง',
    floorsLabel: '1 ชั้น',
    roofColorName: 'หลังคาสีเทา',
    markerColor: '#ea580c',
    description:
      'อาคารเรียนชั้นเดียวหลังคาสีเทาอันเป็นเอกลักษณ์ ตั้งอยู่ใจกลางโรงเรียนด้านหลังเสาธงชาติ มีระเบียงทางเดินหน้าห้องเรียนทอดยาวตลอดแนว',
    labelPosition: [0, 8.8, 0.5],
    targetPosition: [0, 2.5, 0.5],
    cameraPosition: [0, 12, 19.5],
  },
  {
    id: 'saengthian',
    name: 'อาคารเรียนแสงเทียน',
    shortLabel: 'อาคารแสงเทียน',
    zone: 'โซนกลาง (ฝั่งขวา)',
    floorsLabel: '1 ชั้น',
    roofColorName: 'หลังคาสีน้ำเงิน',
    markerColor: '#7c3aed',
    description:
      'อาคารเรียนชั้นเดียวหลังคาสีน้ำเงินสดใส เชื่อมต่อแนวทางเดินกับอาคารสราญสุข รายล้อมด้วยร่มไม้เขียวชอุ่ม บรรยากาศเอื้อต่อการเรียนรู้',
    labelPosition: [16.5, 8.8, 0.5],
    targetPosition: [16.5, 2.5, 0.5],
    cameraPosition: [16.5, 12, 19.5],
  },
  {
    id: 'romruedi',
    name: 'อาคารเรียนร่มฤดี',
    shortLabel: 'อาคารร่มฤดี (2 ชั้น)',
    zone: 'โซนขวา (ทิศตะวันออก)',
    floorsLabel: '2 ชั้น',
    roofColorName: 'หลังคาสีน้ำเงิน',
    markerColor: '#0d9488',
    description:
      'อาคารเรียนสองชั้นหลังคาสีน้ำเงิน ทอดตัวตามแนวยาวด้านทิศตะวันออกของโรงเรียน หันหน้าเข้าสู่สนามหญ้าและลานโรงเรียน มีระเบียงทางเดินทั้งสองชั้น',
    labelPosition: [34, 12.2, 16],
    targetPosition: [34, 4.2, 16],
    cameraPosition: [11, 16, 22],
  },
  {
    id: 'anuban',
    name: 'อาคารอนุบาล',
    shortLabel: 'อาคารอนุบาล',
    zone: 'โซนขวาด้านใน',
    floorsLabel: '1 ชั้น',
    roofColorName: 'หลังคาสีน้ำเงิน',
    markerColor: '#db2777',
    description:
      'อาคารเรียนสำหรับนักเรียนระดับปฐมวัย หลังคาสีน้ำเงินสดใส ตั้งอยู่บริเวณลานด้านตะวันออกเฉียงเหนือ พร้อมสนามเด็กเล่นขนาดย่อมด้านข้าง',
    labelPosition: [31.5, 8.6, -13.5],
    targetPosition: [31.5, 2.4, -13.5],
    cameraPosition: [10, 14, -7],
  },
  {
    id: 'chicken_coop',
    name: 'อาคารเลี้ยงไก่',
    shortLabel: 'อาคารเลี้ยงไก่',
    zone: 'โซนขวา (ทิศเหนือถัดจากอนุบาล)',
    floorsLabel: 'โรงเรือนเกษตร',
    roofColorName: 'หลังคาสีส้มอิฐ',
    markerColor: '#ea580c',
    description:
      'โรงเรือนเลี้ยงไก่เพื่อการเรียนรู้เกษตรพอเพียง ตั้งอยู่ทางทิศเหนือถัดจากอาคารอนุบาล มีตาข่ายโปร่งระบายอากาศ กล่องวางไข่ และลานรั้วไม้สำหรับปล่อยไก่',
    labelPosition: [31.5, 7.2, -26.5],
    targetPosition: [31.5, 1.8, -26.5],
    cameraPosition: [13, 12, -18],
  },
  {
    id: 'garden',
    name: 'แปลงเกษตรโรงเรียน',
    shortLabel: 'แปลงเกษตร',
    zone: 'ด้านหลังกลุ่มอาคารกลาง',
    floorsLabel: 'พื้นที่เรียนรู้เกษตร',
    roofColorName: 'แปลงผักแนวยาว & โรงเรือนเพาะชำ',
    markerColor: '#16a34a',
    description:
      'แปลงเกษตรพอเพียงแนวยาวตั้งอยู่ด้านหลังอาคารห้องประชุม อาคารสราญสุข และอาคารแสงเทียน ประกอบด้วยแปลงผักยกพื้น ค้างผักไม้ไผ่ โรงเรือนเพาะชำ และจุดกักเก็บน้ำ โดยเว้นลานโล่งกว้างไว้ด้านหน้าอาคารสาระวิโรจน์',
    labelPosition: [0, 6.2, -8.5],
    targetPosition: [0, 1.2, -8.5],
    cameraPosition: [0, 15, 7],
  },
  {
    id: 'sarawirot',
    name: 'อาคารเรียนสาระวิโรจน์',
    shortLabel: 'อาคารสาระวิโรจน์ (3 ชั้น)',
    zone: 'โซนหลัง (ทิศเหนือ)',
    floorsLabel: '3 ชั้น',
    roofColorName: 'หลังคาสีน้ำเงิน',
    markerColor: '#dc2626',
    description:
      'อาคารเรียนหลักขนาดใหญ่ 3 ชั้น หลังคาสีน้ำเงิน ตั้งอยู่ทางทิศเหนือด้านหลังสุดของโรงเรียน โดดเด่นด้วยมุขกลางและระเบียงยาวตลอดทั้ง 3 ชั้น',
    labelPosition: [0, 15.8, -27.5],
    targetPosition: [0, 5.5, -27.5],
    cameraPosition: [0, 19, -1],
  },
];

export interface TimePreset {
  id: string;
  label: string;
  hour: number;
}

export const TIME_PRESETS: TimePreset[] = [
  { id: 'morning', label: 'เช้า', hour: 7.5 },
  { id: 'noon', label: 'กลางวัน', hour: 11.5 },
  { id: 'sunset', label: 'ยามเย็น', hour: 17.75 },
  { id: 'night', label: 'กลางคืน', hour: 21.0 },
];
