export const NAV_ITEMS = [
  { id: 'trang-chu', label: 'Trang chủ' },
  { id: 'van-de', label: 'Vấn đề' },
  { id: 'dinh-huong', label: 'Định hướng' },
  { id: 'quy-trinh', label: 'Quy trình' },
  { id: 'giai-phap', label: 'Giải pháp' },
  { id: 'tinh-nang', label: 'Tính năng' },
  { id: 'doi-tuong', label: 'Đối tượng sử dụng' },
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

export const PROBLEMS_CONTENT = {
  heading: 'Những khó khăn trong hoạt động hợp tác hiện nay',
  lead: 'Khi số lượng doanh nghiệp đối tác và sinh viên thực tập tăng lên, việc quản lý bằng bảng tính rời rạc và tin nhắn cá nhân dễ gây sót việc.',
  items: [
    {
      code: '01',
      title: 'Hồ sơ phân tán nhiều nơi',
      detail:
        'Bản scan MOU/MOA, phụ lục hợp đồng và đầu mối liên hệ nằm rải rác ở email cá nhân hoặc thư mục riêng, dễ quên hạn gia hạn.',
    },
    {
      code: '02',
      title: 'Trao đổi qua nhiều nền tảng',
      detail:
        'Cán bộ Khoa và HR trao đổi lịch workshop, chỉnh sửa tin tuyển dụng qua Zalo, email, điện thoại nên khó tra cứu lại lịch sử thống nhất.',
    },
    {
      code: '03',
      title: 'Khó quản lý tiến độ hợp tác',
      detail:
        'Cuối học kỳ phải tổng hợp thủ công xem doanh nghiệp nào đã tiếp nhận thực tập sinh, tổ chức bao nhiêu buổi hướng nghiệp và tỷ lệ đạt.',
    },
    {
      code: '04',
      title: 'Kết nối tuyển dụng chưa hiệu quả',
      detail:
        'Doanh nghiệp khó đánh giá năng lực thực tế qua CV đơn thuần, còn sinh viên thiếu kênh tin thực tập đã được Nhà trường kiểm chứng.',
    },
  ],
};

export const QUIZ_QUESTIONS = [
  {
    q: 'Khi tham gia một dự án nhóm ở trường, bạn thường hứng thú nhất với vai trò nào?',
    options: [
      {
        label: 'A',
        text: 'Phân tích số liệu, viết mã hoặc xử lý bài toán kỹ thuật',
        track: 'tech',
      },
      {
        label: 'B',
        text: 'Lập kế hoạch truyền thông, thuyết trình và kết nối mọi người',
        track: 'biz',
      },
      {
        label: 'C',
        text: 'Theo dõi tiến độ, ngân sách và sắp xếp quy trình làm việc',
        track: 'ops',
      },
      {
        label: 'D',
        text: 'Thiết kế giao diện, hình ảnh và thử nghiệm ý tưởng mới',
        track: 'creative',
      },
    ],
  },
  {
    q: 'Bạn thích học hỏi kỹ năng mới theo cách nào nhất?',
    options: [
      {
        label: 'A',
        text: 'Tự thực hành code, xử lý bảng dữ liệu hoặc thử nghiệm công cụ',
        track: 'tech',
      },
      {
        label: 'B',
        text: 'Thảo luận tình huống kinh doanh thực tế và tìm hiểu thị trường',
        track: 'biz',
      },
      {
        label: 'C',
        text: 'Đọc hướng dẫn, phân tích cấu trúc và lập checklist từng bước',
        track: 'ops',
      },
      {
        label: 'D',
        text: 'Xem sản phẩm trực quan, phác thảo và tự tay thiết kế',
        track: 'creative',
      },
    ],
  },
  {
    q: 'Nếu thực tập 3 tháng tại doanh nghiệp, bạn mong muốn môi trường làm việc ra sao?',
    options: [
      {
        label: 'A',
        text: 'Tập trung chuyên sâu vào sản phẩm số, dữ liệu và công nghệ',
        track: 'tech',
      },
      {
        label: 'B',
        text: 'Năng động, thường xuyên gặp gỡ khách hàng và đối tác',
        track: 'biz',
      },
      {
        label: 'C',
        text: 'Rõ ràng, có quy trình và chỉ số đo lường công việc cụ thể',
        track: 'ops',
      },
      {
        label: 'D',
        text: 'Cởi mở, khuyến khích thử nghiệm ý tưởng và tư duy thẩm mỹ',
        track: 'creative',
      },
    ],
  },
  {
    q: 'Điểm mạnh nổi bật nhất mà bạn bè thường nhận xét về bạn là gì?',
    options: [
      {
        label: 'A',
        text: 'Tư duy logic, cẩn trọng và thích tìm nguyên nhân gốc rễ',
        track: 'tech',
      },
      {
        label: 'B',
        text: 'Giao tiếp tự tin, thuyết phục tốt và nhanh nhạy xu hướng',
        track: 'biz',
      },
      {
        label: 'C',
        text: 'Đáng tin cậy, ngăn nắp và kiểm soát chi tiết tốt',
        track: 'ops',
      },
      {
        label: 'D',
        text: 'Giàu trí tưởng tượng, có gu thẩm mỹ và truyền đạt cuốn hút',
        track: 'creative',
      },
    ],
  },
  {
    q: 'Bạn muốn đưa minh chứng nào lên Skill Passport đầu tiên?',
    options: [
      {
        label: 'A',
        text: 'Đồ án phân tích dữ liệu, phần mềm hoặc tự động hóa',
        track: 'tech',
      },
      {
        label: 'B',
        text: 'Chiến dịch marketing, hoạt động câu lạc bộ hoặc dự án kinh doanh',
        track: 'biz',
      },
      {
        label: 'C',
        text: 'Kinh nghiệm điều phối dự án, phân tích tài chính hoặc vận hành',
        track: 'ops',
      },
      {
        label: 'D',
        text: 'Portfolio thiết kế UI/UX, nội dung đa phương tiện hoặc thương hiệu',
        track: 'creative',
      },
    ],
  },
];

export const CAREER_TRACKS = {
  tech: {
    title: 'Công nghệ, Dữ liệu & Phân tích Hệ thống',
    desc: 'Bạn có tư duy logic và phù hợp với các vị trí giải quyết bài toán bằng dữ liệu, phần mềm hoặc công cụ số.',
    roles: [
      'Data Analyst Intern',
      'Business Analyst (BA)',
      'Software / Web Developer Intern',
    ],
    skills: [
      'SQL & Phân tích dữ liệu',
      'Tư duy hệ thống & Quy trình',
      'Đồ án thực tế lưu trên GitHub',
    ],
  },
  biz: {
    title: 'Kinh doanh, Marketing & Phát triển Thị trường',
    desc: 'Bạn năng động, nhạy bén với nhu cầu thị trường và phù hợp với công việc kết nối khách hàng, đối tác.',
    roles: [
      'Digital Marketing Intern',
      'Business Development (BD)',
      'Account / Partnership Executive',
    ],
    skills: [
      'Nghiên cứu thị trường & Khách hàng',
      'Thuyết trình & Đàm phán',
      'Đo lường hiệu quả chiến dịch',
    ],
  },
  ops: {
    title: 'Tài chính, Vận hành & Quản trị Dự án',
    desc: 'Bạn đề cao tính chính xác, cấu trúc rõ ràng và phù hợp với vai trò điều phối, kiểm soát tiến độ và nguồn lực.',
    roles: [
      'Operations / Supply Chain Intern',
      'Financial Analyst Intern',
      'Project Coordinator',
    ],
    skills: [
      'Lập kế hoạch & Quản lý tiến độ',
      'Excel nâng cao & Báo cáo quản trị',
      'Thiết lập checklist vận hành',
    ],
  },
  creative: {
    title: 'Thiết kế Sản phẩm & Truyền thông Sáng tạo',
    desc: 'Bạn có tư duy thẩm mỹ tốt, truyền tải thông điệp trực quan và phù hợp với công việc thiết kế trải nghiệm người dùng.',
    roles: [
      'UI/UX Design Intern',
      'Content & Brand Creative',
      'Graphic / Multimedia Designer',
    ],
    skills: [
      'Figma & Thiết kế giao diện',
      'Xây dựng Portfolio dự án',
      'Kể chuyện thương hiệu',
    ],
  },
};

export const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Đăng ký tài khoản',
    detail:
      'Sinh viên tạo tài khoản trực tiếp; Nhà trường và Doanh nghiệp đăng ký kèm tên đơn vị để Quản trị viên xác minh.',
  },
  {
    step: '02',
    title: 'Kết nối nhà trường và doanh nghiệp',
    detail:
      'Khoa tạo hồ sơ đối tác, tải lên MOU/MOA và thiết lập mốc nhắc gia hạn trước 30 ngày.',
  },
  {
    step: '03',
    title: 'Trao đổi và triển khai hợp tác',
    detail:
      'Hai bên nhắn tin trực tiếp, đặt lịch họp và tổ chức hội thảo nghề nghiệp có điểm danh bằng mã QR.',
  },
  {
    step: '04',
    title: 'Đăng tải cơ hội việc làm',
    detail:
      'HR doanh nghiệp đăng tin thực tập; cán bộ Khoa kiểm duyệt nội dung trước khi hiển thị công khai.',
  },
  {
    step: '05',
    title: 'Sinh viên ứng tuyển',
    detail:
      'Sinh viên nộp CV kèm Skill Passport đã xác thực, theo dõi trạng thái phỏng vấn và nhận đánh giá sau thực tập.',
  },
];

export const ROLE_SOLUTIONS = [
  {
    id: 'school',
    label: 'Nhà trường & Khoa',
    summary:
      'Giảm thao tác tổng hợp thủ công cho cán bộ phòng hợp tác và giáo vụ Khoa.',
    tasks: [
      'Quản lý danh sách doanh nghiệp đối tác, lưu file MOU/MOA và nhận cảnh báo hết hạn trước 30 ngày.',
      'Kiểm duyệt tin thực tập của doanh nghiệp (duyệt hoặc từ chối kèm lý do) trước khi sinh viên nhìn thấy.',
      'Tạo sự kiện, xuất mã QR điểm danh và xác thực minh chứng đồ án/hoạt động trên Skill Passport.',
      'Xem thống kê số đối tác, sự kiện, tỷ lệ sinh viên ứng tuyển và xuất file CSV báo cáo.',
    ],
    ctaLabel: 'Dùng thử giao diện Nhà trường',
  },
  {
    id: 'company',
    label: 'Doanh nghiệp (HR)',
    summary:
      'Tiếp cận ứng viên có kỹ năng được Khoa xác nhận và phối hợp tuyển dụng gọn nhẹ.',
    tasks: [
      'Quản lý hồ sơ doanh nghiệp và đăng tin thực tập, việc làm gửi Khoa kiểm duyệt.',
      'Xem danh sách ứng viên kèm Skill Passport, lọc ứng viên và cập nhật trạng thái phỏng vấn.',
      'Đề xuất lịch workshop, hội thảo tuyển dụng cùng Khoa và trao đổi trực tiếp qua tin nhắn.',
      'Gửi đánh giá sinh viên sau kỳ thực tập; kết quả được gắn xác thực ngay lên Skill Passport.',
    ],
    ctaLabel: 'Dùng thử giao diện Doanh nghiệp',
  },
  {
    id: 'student',
    label: 'Sinh viên',
    summary:
      'Biết mình hợp hướng nào, tích lũy minh chứng thật và ứng tuyển vào vị trí đã được duyệt.',
    tasks: [
      'Thêm đồ án môn học, chứng chỉ, hoạt động vào Skill Passport và gửi yêu cầu Khoa xác thực.',
      'Tạo đường dẫn công khai và mã QR để gắn vào CV hoặc gửi trực tiếp cho nhà tuyển dụng.',
      'Lưu CV, xem các tin thực tập đã được Khoa duyệt và theo dõi tiến độ từng hồ sơ.',
      'Đăng ký tham gia hội thảo nghề nghiệp và điểm danh nhanh bằng QR.',
    ],
    ctaLabel: 'Dùng thử giao diện Sinh viên',
  },
];

export const PILOT_KPIS = [
  { value: '—', label: 'Đơn vị trường học tham gia', note: 'Đang cập nhật số liệu thí điểm' },
  { value: '—', label: 'Doanh nghiệp đối tác', note: 'Đang cập nhật số liệu thí điểm' },
  { value: '—', label: 'Skill Passport đã xác thực', note: 'Đang cập nhật số liệu thí điểm' },
  { value: '—', label: 'Tin thực tập & việc làm', note: 'Đang cập nhật số liệu thí điểm' },
];

export const FEATURE_MODULES = [
  {
    id: 'mou',
    tab: 'Hồ sơ MOU/MOA',
    title: 'Quản lý hồ sơ hợp tác và cảnh báo gia hạn',
    desc: 'Lưu trữ tập trung thỏa thuận hợp tác, hợp đồng, phụ lục và đầu mối liên hệ theo từng doanh nghiệp.',
    bullets: [
      'Tìm kiếm và lọc hợp đồng theo trạng thái hoạt động hoặc sắp hết hạn.',
      'Cảnh báo tự động trước 30 ngày khi MOU/MOA gần đến ngày kết thúc.',
      'Lưu trữ file đính kèm trên dịch vụ lưu trữ ngoài, phân quyền truy cập theo tổ chức.',
    ],
  },
  {
    id: 'connect',
    tab: 'Nhắn tin & Phòng họp',
    title: 'Trao đổi trực tiếp và đặt lịch họp trực tuyến',
    desc: 'Giữ toàn bộ lịch sử trao đổi giữa cán bộ Khoa và HR ngay trong bối cảnh từng kỳ hợp tác.',
    bullets: [
      'Nhắn tin 1-1 thời gian thực giữa Nhà trường và Doanh nghiệp.',
      'Tạo lịch họp kèm liên kết Google Meet hoặc Jitsi ngay trong ứng dụng.',
      'Thông báo trong ứng dụng khi có tin nhắn hoặc yêu cầu duyệt mới.',
    ],
  },
  {
    id: 'events',
    tab: 'Sự kiện & QR',
    title: 'Tổ chức hội thảo, đăng ký và điểm danh QR',
    desc: 'Thay thế danh sách giấy bằng luồng đăng ký trực tuyến và quét mã QR tại hội trường.',
    bullets: [
      'Khoa tạo sự kiện hoặc duyệt đề xuất workshop từ doanh nghiệp.',
      'Sinh viên đăng ký hoặc hủy tham gia chỉ với một thao tác.',
      'Điểm danh bằng mã QR và tự động tổng hợp danh sách tham dự.',
    ],
  },
  {
    id: 'recruitment',
    tab: 'Tuyển dụng',
    title: 'Luồng tuyển dụng có kiểm duyệt từ Khoa',
    desc: 'Đảm bảo tin thực tập phù hợp chương trình đào tạo và giúp HR xem đúng năng lực ứng viên.',
    bullets: [
      'Doanh nghiệp đăng tin → Khoa duyệt hoặc từ chối kèm lý do → Sinh viên ứng tuyển.',
      'HR xem CV kèm Skill Passport và cập nhật trạng thái hồ sơ ứng viên.',
      'Đánh giá cuối kỳ thực tập được ghi nhận thành minh chứng xác thực.',
    ],
  },
  {
    id: 'passport',
    tab: 'Skill Passport',
    title: 'Hồ sơ năng lực số xác thực và chia sẻ QR',
    desc: 'Ghi nhận quá trình rèn luyện của sinh viên dưới dạng minh chứng có người xác thực cụ thể.',
    bullets: [
      'Sinh viên tự quản lý dự án, chứng chỉ, hoạt động và chọn mục nào hiển thị công khai.',
      'Khoa xác thực đồ án/hoạt động; Doanh nghiệp xác thực kết quả thực tập.',
      'Trang công khai /passport/:code không cần đăng nhập và hỗ trợ quét mã QR.',
    ],
  },
];

export const SAMPLE_PASSPORT = {
  code: 'EF-DEMO-01',
  fullName: 'Lê Hoàng Nam (Mẫu)',
  major: 'Kỹ thuật Phần mềm – Khóa K2023 (Mẫu)',
  school: 'Trường Đại học Công nghệ EduFlow (Mẫu)',
  careerTrack: 'Công nghệ, Dữ liệu & Phân tích Hệ thống',
  skills: ['React', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Làm việc nhóm'],
  items: [
    {
      title: 'Xây dựng cổng thông tin câu lạc bộ sinh viên (Mẫu)',
      type: 'Dự án',
      issuer: 'Khoa CNTT – ĐH EduFlow (Mẫu)',
      status: 'Đã xác thực',
    },
    {
      title: 'Thực tập sinh Frontend ReactJS – Kỳ Hè (Mẫu)',
      type: 'Đánh giá thực tập',
      issuer: 'Công ty Cổ phần Công nghệ NexusTech (Mẫu)',
      status: 'Đã xác thực',
    },
    {
      title: 'Chứng chỉ Workshop UI/UX thực chiến (Mẫu)',
      type: 'Chứng chỉ',
      issuer: 'NexusTech (Mẫu)',
      status: 'Chờ xác thực',
    },
  ],
};

export const ABOUT_CONTENT = {
  heading: 'Về nền tảng EduFlow',
  paragraphs: [
    'EduFlow được xây dựng với mục tiêu giảm khoảng cách giữa đào tạo trong trường đại học và nhu cầu tuyển dụng thực tế tại doanh nghiệp.',
    'Thay vì tách rời thành phần mềm quản lý nội bộ của nhà trường và trang việc làm bên ngoài, EduFlow đặt ba đối tượng — Nhà trường, Doanh nghiệp và Sinh viên — vào cùng một quy trình liên thông từ ký kết hợp tác, tổ chức sự kiện đến thực tập và xác thực năng lực.',
  ],
  highlights: [
    { label: 'Phân quyền rõ ràng', detail: '4 vai trò tách biệt: Admin, Nhà trường, Doanh nghiệp, Sinh viên.' },
    { label: 'Dữ liệu kiểm chứng', detail: 'Minh chứng trên Skill Passport gắn với người xác thực cụ thể.' },
    { label: 'Triển khai gọn nhẹ', detail: 'Sử dụng trực tiếp trên trình duyệt, không cần cài đặt phần mềm.' },
  ],
};

export const FINAL_CTA_CONTENT = {
  heading: 'Sẵn sàng kết nối hệ sinh thái giáo dục và doanh nghiệp?',
  description: 'Bắt đầu hành trình chuyển đổi số hoạt động hợp tác cùng EduFlow.',
  buttonLabel: 'Trải nghiệm EduFlow',
  buttonTo: '/register',
};
