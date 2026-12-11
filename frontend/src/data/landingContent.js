export const NAV_ITEMS = [
  { id: 'trang-chu', label: 'Trang chủ' },
  { id: 'van-de', label: 'Vấn đề' },
  { id: 'dinh-huong', label: 'Định hướng' },
  { id: 'giai-phap', label: 'Giải pháp' },
  { id: 'tinh-nang', label: 'Tính năng' },
  { id: 'gioi-thieu', label: 'Giới thiệu' },
];

export const HERO_CONTENT = {
  headline:
    'Kết nối phòng hợp tác nhà trường, HR doanh nghiệp và sinh viên trên cùng một hồ sơ.',
  description:
    'Cán bộ Khoa theo dõi hạn MOU/MOA và duyệt tin tuyển dụng; HR xem ứng viên kèm minh chứng thực tế; sinh viên tích lũy Skill Passport để ứng tuyển đúng vị trí.',
  primaryCta: {
    label: 'Đăng ký tài khoản',
    to: '/register',
  },
  secondaryCta: {
    label: 'Thử định hướng nghề nghiệp',
    href: '#dinh-huong',
  },
  highlights: [
    'Cảnh báo hợp đồng MOU/MOA sắp hết hạn trước 30 ngày',
    'Tin thực tập qua Khoa kiểm duyệt trước khi mở ứng tuyển',
    'Skill Passport xác thực minh chứng và chia sẻ bằng mã QR',
  ],
};

export const ASSISTANT_TOPICS = [
  {
    id: 'school',
    label: 'Cán bộ Khoa / Trường',
    question: 'Quản lý danh sách doanh nghiệp đối tác và hạn MOU/MOA thế nào?',
    answer:
      'Lưu trữ tập trung từng thỏa thuận MOU/MOA, tự động nhắc lịch gia hạn trước 30 ngày và kiểm duyệt tin thực tập trước khi gửi tới sinh viên.',
    ctaLabel: 'Dùng thử vai trò Nhà trường',
    ctaTo: '/login',
  },
  {
    id: 'company',
    label: 'HR Doanh nghiệp',
    question: 'Làm sao lọc ứng viên thực tập có kỹ năng thực tế?',
    answer:
      'Đăng tin thực tập gửi Khoa duyệt, xem hồ sơ Skill Passport đã có xác nhận dự án/chứng chỉ từ giảng viên và gửi đánh giá sau kỳ thực tập.',
    ctaLabel: 'Dùng thử vai trò Doanh nghiệp',
    ctaTo: '/login',
  },
  {
    id: 'student',
    label: 'Sinh viên',
    question: 'Em chưa có nhiều kinh nghiệm thì bắt đầu từ đâu?',
    answer:
      'Làm bài trắc nghiệm 5 câu để gợi ý hướng nghề, lưu lại đồ án môn học và hoạt động câu lạc bộ vào Skill Passport để gửi Khoa xác thực.',
    ctaLabel: 'Làm trắc nghiệm 5 câu',
    ctaHref: '#dinh-huong',
  },
  {
    id: 'passport',
    label: 'Skill Passport & QR',
    question: 'Nhà tuyển dụng xem hồ sơ năng lực bằng cách nào?',
    answer:
      'Mỗi sinh viên có một đường dẫn công khai và mã QR riêng, chỉ hiển thị các minh chứng sinh viên cho phép công khai cùng dấu xác thực từ Khoa hoặc Doanh nghiệp.',
    ctaLabel: 'Đăng ký tài khoản sinh viên',
    ctaTo: '/register',
  },
];
