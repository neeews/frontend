import { Link } from 'react-router-dom'
import { OPERATOR, CONSENT_ITEMS } from '../constants/privacy'
import '../styles/document.css'

export default function PrivacyPolicyPage() {
  return (
    <div className="doc-page">
      <div className="doc-wrap">
        <Link to="/" className="doc-back">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          메인으로
        </Link>

        <h1>개인정보 수집·이용 동의 및 처리방침</h1>
        <p className="doc-meta">시행일: {OPERATOR.effectiveDate}</p>

        <section className="doc-summary">
          <h2>개인정보 수집·이용 동의 (요약)</h2>
          <p>
            {OPERATOR.service}는 「개인정보 보호법」 제15조에 따라 아래와 같이 개인정보를 수집·이용하며,
            회원가입 시 이에 대한 동의를 받습니다.
          </p>
          <div className="doc-table-scroll">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>수집 항목</th>
                  <th>수집·이용 목적</th>
                  <th>보유·이용 기간</th>
                </tr>
              </thead>
              <tbody>
                {CONSENT_ITEMS.map(row => (
                  <tr key={row.items}>
                    <td>{row.items}</td>
                    <td>{row.purpose}</td>
                    <td>{row.period}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="doc-notice">
            <strong>동의를 거부할 권리 및 거부 시 불이익</strong><br />
            귀하는 위 개인정보의 수집·이용에 대한 동의를 거부할 수 있습니다. 다만 위 항목은 서비스 제공에
            반드시 필요한 최소한의 정보이므로, 동의하지 않으실 경우 회원가입이 제한되며 북마크·검색 기록·건의사항 등
            로그인이 필요한 기능을 이용하실 수 없습니다. 로그인 없이 기사를 읽고 검색하는 기능은 그대로 이용하실 수 있습니다.
          </p>
        </section>

        <h2 className="doc-h2">개인정보 처리방침 (전문)</h2>

        <section>
          <h3>제1조 (개인정보의 처리 목적)</h3>
          <p>{OPERATOR.service}는 다음의 목적으로 개인정보를 처리하며, 목적이 변경되는 경우 사전에 동의를 받습니다.</p>
          <ol>
            <li>회원 가입 의사 확인, 회원 식별, 로그인 인증 및 로그인 상태 유지</li>
            <li>이메일 주소의 실제 소유 여부 확인 및 비밀번호 재설정</li>
            <li>북마크, 읽은 기사 표시, 최근 검색어 등 회원 전용 기능 제공</li>
            <li>건의사항 접수 및 처리 결과 확인</li>
            <li>관리자 권한 구분 등 서비스 운영·관리</li>
          </ol>
        </section>

        <section>
          <h3>제2조 (처리하는 개인정보 항목)</h3>
          <ul>
            <li><strong>회원가입 시 (필수)</strong> — 이름, 이메일 주소, 비밀번호</li>
            <li><strong>가입 시 자동 생성</strong> — 가입 일시, 회원 권한 구분(일반/관리자)</li>
            <li><strong>이메일 인증 시</strong> — 이메일 주소, 6자리 인증 코드, 발급 일시, 만료 일시</li>
            <li><strong>로그인 유지</strong> — 리프레시 토큰 값과 만료 일시</li>
            <li><strong>서비스 이용 과정에서 생성</strong> — 북마크한 기사와 저장 시각, 읽은 기사와 최초·최근 열람 시각, 검색어와 검색 시각</li>
            <li><strong>건의사항 작성 시</strong> — 제목, 내용, 작성자 이메일 주소</li>
          </ul>
          <p>
            비밀번호는 BCrypt 단방향 해시로 변환하여 저장하므로 운영자도 원래 값을 알 수 없습니다.
            주민등록번호 등 고유식별정보와 민감정보는 일절 수집하지 않습니다.
          </p>
        </section>

        <section>
          <h3>제3조 (개인정보의 처리 및 보유 기간)</h3>
          <ul>
            <li><strong>회원 정보(이름·이메일·비밀번호)</strong> — 회원 탈퇴 시 즉시 파기</li>
            <li><strong>이메일 인증 코드</strong> — 발급 후 5분이 지나면 효력 상실, 회원가입 또는 비밀번호 재설정이 완료되면 즉시 삭제</li>
            <li><strong>리프레시 토큰</strong> — 발급 후 7일, 로그아웃 또는 재로그인 시 즉시 삭제</li>
            <li><strong>액세스 토큰</strong> — 발급 후 30분 (서버에 저장하지 않음)</li>
            <li><strong>북마크·읽은 기사·검색 기록</strong> — 회원 탈퇴 시 즉시 파기. 검색 기록은 마이페이지에서 언제든 직접 삭제할 수 있습니다.</li>
            <li><strong>건의사항</strong> — 처리 이력 확인을 위해 작성자 이메일 주소와 함께 보관되며, 회원 탈퇴 시 자동으로 삭제되지 않습니다. 삭제를 원하시면 아래 보호책임자 연락처로 요청해 주십시오.</li>
          </ul>
          <p>
            다른 법령에서 보존 기간을 따로 정한 경우에는 해당 기간 동안 보관한 후 지체 없이 파기합니다.
          </p>
        </section>

        <section>
          <h3>제4조 (개인정보의 제3자 제공)</h3>
          <p>
            {OPERATOR.service}는 이용자의 개인정보를 제3자에게 제공하지 않습니다.
            다만 「개인정보 보호법」 제17조·제18조에 따라 이용자가 사전에 동의한 경우, 또는 법령에 특별한 규정이 있거나
            수사기관이 적법한 절차에 따라 요구하는 경우에 한해 제공할 수 있습니다.
          </p>
          <p>
            기사 요약에 사용하는 인공지능 모델은 운영자가 직접 관리하는 서버에서 동작하며 기사 본문만을 입력받습니다.
            이용자의 개인정보는 외부 인공지능 서비스로 전송되지 않습니다.
          </p>
        </section>

        <section>
          <h3>제5조 (개인정보 처리의 위탁)</h3>
          <p>{OPERATOR.service}는 서비스 제공을 위해 아래와 같이 개인정보 처리 업무를 위탁하고 있습니다.</p>
          <div className="doc-table-scroll">
            <table className="doc-table">
              <thead>
                <tr>
                  <th>수탁자</th>
                  <th>위탁 업무</th>
                  <th>이전되는 항목·국가</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Google LLC (Gmail SMTP)</td>
                  <td>인증 코드·비밀번호 재설정 메일 발송</td>
                  <td>이메일 주소 / 미국</td>
                </tr>
                <tr>
                  <td>Vercel Inc.</td>
                  <td>웹사이트 호스팅 및 접속 처리</td>
                  <td>접속 기록 / 미국</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            위탁 계약 시 개인정보의 안전한 관리에 관한 사항을 문서로 정하고 있으며, 수탁자가 변경될 경우 본 처리방침을 통해 공개합니다.
            이용자는 국외 이전을 거부할 수 있으나, 이 경우 이메일 인증이 필요한 회원가입 절차를 진행할 수 없습니다.
          </p>
        </section>

        <section>
          <h3>제6조 (개인정보의 파기 절차 및 방법)</h3>
          <p>
            개인정보는 보유 기간이 지나거나 처리 목적이 달성되면 지체 없이 파기합니다.
            전자적 파일 형태의 정보는 데이터베이스에서 레코드를 삭제하여 복구할 수 없도록 하며,
            출력물이 있는 경우 분쇄하거나 소각하여 파기합니다.
            회원 탈퇴 시에는 회원 정보와 함께 북마크, 읽은 기사 기록, 검색 기록, 로그인 토큰이 한 번에 삭제됩니다.
          </p>
        </section>

        <section>
          <h3>제7조 (정보주체와 법정대리인의 권리·의무 및 행사 방법)</h3>
          <p>이용자는 언제든지 다음 권리를 행사할 수 있습니다.</p>
          <ol>
            <li>개인정보 열람 요구</li>
            <li>오류가 있을 경우 정정 요구</li>
            <li>삭제 요구</li>
            <li>처리 정지 요구</li>
          </ol>
          <p>
            <strong>서비스 내에서 직접 행사하는 방법</strong> — 마이페이지에서 가입 정보와 북마크·검색 기록을 열람할 수 있고,
            검색 기록 삭제와 회원 탈퇴를 직접 실행할 수 있습니다. 비밀번호는 로그인 화면의 &ldquo;비밀번호를 잊으셨나요?&rdquo;를 통해
            이메일 인증 후 변경할 수 있습니다.
          </p>
          <p>
            <strong>그 밖의 요구</strong> — 이름 변경, 건의사항 삭제 등 화면에서 제공하지 않는 요구는 아래 보호책임자 연락처로
            접수해 주시면 지체 없이(10일 이내) 조치하고 결과를 알려드립니다.
            권리 행사는 법정대리인이나 위임을 받은 자를 통해서도 가능합니다.
          </p>
        </section>

        <section>
          <h3>제8조 (만 14세 미만 아동의 개인정보 처리)</h3>
          <p>
            {OPERATOR.service}는 「개인정보 보호법」 제22조의2에 따라 만 14세 미만 아동의 개인정보를 법정대리인의 동의 없이
            처리하지 않습니다. 만 14세 미만 아동은 회원가입을 할 수 없으며, 가입 후 만 14세 미만임이 확인된 경우
            해당 계정과 개인정보를 지체 없이 파기합니다.
          </p>
        </section>

        <section>
          <h3>제9조 (개인정보 자동 수집 장치의 설치·운영 및 거부)</h3>
          <p>
            {OPERATOR.service}는 광고나 이용자 행태 분석을 위한 쿠키를 사용하지 않습니다.
            다만 로그인 상태를 유지하기 위해 브라우저의 로컬 저장소(localStorage)에 인증 토큰과 회원 정보를,
            이미 읽은 기사를 흐리게 표시하기 위해 최근 기사 번호 목록(최대 500건)을 저장합니다.
            이 정보는 이용자의 브라우저에만 저장되며, 로그아웃하거나 브라우저의 사이트 데이터 삭제 기능을 사용하면 모두 제거됩니다.
            저장을 거부하면 로그인 상태가 유지되지 않습니다.
          </p>
        </section>

        <section>
          <h3>제10조 (개인정보의 안전성 확보 조치)</h3>
          <ul>
            <li>비밀번호는 BCrypt 단방향 해시로 저장하여 원문을 보관하지 않습니다.</li>
            <li>로그인 인증에 JWT를 사용하며, 액세스 토큰은 30분 만에 만료되도록 짧게 유지합니다.</li>
            <li>리프레시 토큰은 사용 즉시 폐기하고 새로 발급하며, 로그아웃 시 서버에서 삭제합니다.</li>
            <li>허용된 도메인에서 오는 요청만 처리하도록 접근 출처를 제한합니다.</li>
            <li>관리자 기능은 별도 권한을 가진 계정만 접근할 수 있도록 분리되어 있습니다.</li>
            <li>인증 메일 발송 구간에 TLS 암호화를 적용합니다.</li>
          </ul>
        </section>

        <section>
          <h3>제11조 (개인정보 보호책임자)</h3>
          <p>
            개인정보 처리에 관한 문의, 불만 처리, 피해 구제는 아래로 연락해 주시면 지체 없이 답변해 드립니다.
          </p>
          <ul className="doc-contact">
            <li>개인정보 보호책임자: {OPERATOR.manager}</li>
            <li>연락처: {OPERATOR.email}</li>
          </ul>
        </section>

        <section>
          <h3>제12조 (권익침해 구제 방법)</h3>
          <p>
            개인정보 침해로 인한 구제를 받고자 하실 경우 아래 기관에 분쟁 해결이나 상담을 신청하실 수 있습니다.
          </p>
          <ul>
            <li>개인정보 분쟁조정위원회 — (국번없이) 1833-6972 / www.kopico.go.kr</li>
            <li>개인정보 침해신고센터 — (국번없이) 118 / privacy.kisa.or.kr</li>
            <li>대검찰청 사이버수사과 — (국번없이) 1301 / www.spo.go.kr</li>
            <li>경찰청 사이버수사국 — (국번없이) 182 / ecrm.police.go.kr</li>
          </ul>
          <p>
            또한 개인정보의 열람·정정·삭제·처리정지 요구에 대한 처분에 불복하는 경우
            「행정심판법」에 따라 행정심판을 청구할 수 있습니다.
          </p>
        </section>

        <section>
          <h3>제13조 (처리방침의 변경)</h3>
          <p>
            본 개인정보 처리방침은 {OPERATOR.effectiveDate}부터 적용됩니다.
            법령이나 서비스 변경에 따라 내용이 추가·삭제·수정되는 경우 시행 7일 전부터 본 페이지를 통해 공지하며,
            이용자에게 불리한 변경의 경우 30일 전에 공지합니다.
          </p>
        </section>

        <p className="doc-footer-link">
          <Link to="/signup">회원가입으로 돌아가기</Link>
        </p>
      </div>
    </div>
  )
}
