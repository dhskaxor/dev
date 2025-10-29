# Photo Diary PWA

사진 기반 여행 다이어리 PWA 애플리케이션

## 주요 기능

- 📸 사진 업로드 및 EXIF 메타데이터 추출
- 🗺️ 지도 기반 사진 표시 및 동선 표현
- 📅 날짜별 사진 필터링
- 💾 오프라인/온라인 동기화 (IndexedDB + 서버)
- 🔐 JWT 인증 시스템
- 🤝 공유 기능 (공개/비공개)
- 👥 멤버 초대 기능

## 기술 스택

### 백엔드
- Spring Boot 3.x
- GraphQL
- JWT Authentication
- PostgreSQL + TimeScaleDB
- JPA/Hibernate

### 프론트엔드
- React 18
- PWA (Progressive Web App)
- IndexedDB for offline storage
- 지도 API (카카오맵/네이버맵)
- 반응형 여행 테마 디자인

## 프로젝트 구조

```
photo_diary/
├── backend/              # Spring Boot API 서버
│   ├── src/
│   ├── build.gradle
│   └── ...
├── frontend/             # React PWA 클라이언트
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── ...
├── admin/               # 관리자 콘솔
└── docs/                # 문서
```

## 설치 및 실행

### 🐳 Docker를 사용한 실행 (권장)

1. **프로젝트 클론**
   ```bash
   git clone <repository-url>
   cd photo_diary
   ```

2. **Docker Compose로 전체 스택 실행**
   ```bash
   docker-compose up -d
   ```

3. **서비스 접속**
   - 프론트엔드: http://localhost:3000
   - 백엔드 API: http://localhost:8080/api
   - GraphQL Playground: http://localhost:8080/api/graphiql

### 🔧 개발 환경 설정

#### 백엔드 실행
```bash
cd backend

# 데이터베이스 실행 (Docker 사용)
docker run --name photo_diary_db \
  -e POSTGRES_DB=photo_diary_db \
  -e POSTGRES_USER=photo_diary_user \
  -e POSTGRES_PASSWORD=photo_diary_pass \
  -p 5432:5432 \
  -d timescale/timescaledb:latest-pg14

# 백엔드 실행
./gradlew bootRun
```

#### 프론트엔드 실행
```bash
cd frontend
npm install
npm start
```

## 환경 설정

### 환경 변수 설정

**백엔드 환경 변수 (.env 또는 application.yml)**
```yaml
# 데이터베이스 설정
DB_USERNAME=photo_diary_user
DB_PASSWORD=photo_diary_pass

# JWT 설정
JWT_SECRET=your-secret-key-here-make-it-long-and-complex

# 파일 업로드 설정
FILE_UPLOAD_DIR=./uploads

# 외부 API 키
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
```

**프론트엔드 환경 변수 (.env)**
```bash
REACT_APP_GRAPHQL_URL=http://localhost:8080/api/graphql
REACT_APP_KAKAO_MAP_API_KEY=your-kakao-map-api-key
REACT_APP_NAVER_MAP_API_KEY=your-naver-map-api-key
```

### 데이터베이스 초기화

TimeScaleDB가 포함된 PostgreSQL 데이터베이스가 실행되면 자동으로 스키마가 생성됩니다.

### 지도 API 키 설정

1. **카카오맵 API 키**
   - [Kakao Developers](https://developers.kakao.com/)에서 앱 생성
   - JavaScript 키 발급

2. **네이버맵 API 키**
   - [NAVER Cloud Platform](https://www.ncloud.com/product/applicationService/maps)에서 API 키 발급

## 📱 PWA 기능

이 앱은 Progressive Web App으로 다음 기능을 지원합니다:

- **오프라인 지원**: IndexedDB를 통한 로컬 데이터 저장
- **앱 설치**: 브라우저에서 홈 화면에 추가 가능
- **푸시 알림**: (향후 구현 예정)
- **백그라운드 동기화**: 온라인 상태가 되면 자동 동기화

## 🗺️ 지도 기능

- **사진 위치 표시**: EXIF GPS 데이터 기반 위치 표시
- **동선 표시**: 사진 촬영 시간 순서대로 동선 표시
- **날짜 필터**: 특정 날짜의 사진만 지도에 표시
- **클러스터링**: 가까운 위치의 사진들을 그룹으로 표시

## 🔄 오프라인/온라인 동기화

- **오프라인 모드**: 인터넷 연결이 없어도 사진 업로드 및 편집 가능
- **자동 동기화**: 온라인 상태가 되면 자동으로 서버와 동기화
- **충돌 해결**: 서버와 로컬 데이터 충돌 시 자동 해결

## 📤 공유 기능

- **공개 앨범**: 모든 사용자가 볼 수 있는 공개 앨범
- **비공개 앨범**: 초대받은 사용자만 볼 수 있는 비공개 앨범
- **멤버 관리**: 앨범별 멤버 초대 및 권한 관리 (소유자/편집자/보기 전용) 