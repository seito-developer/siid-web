import { SITE_URL, absoluteUrl, pages } from '@/constants/meta';
import { getBooks } from '@/lib/getBooks';
import { getCoursePlansData } from '@/lib/getCoursePlans';

// コース・講師の構造化データ(JSON-LD。Issue #188 / siid-marketing#356)。
// 料金は画面に出している coursePlans.json から作り、画面と食い違わないようにする。
// 料金の無いプラン(顧問プラン)はコースではないので入れない。
// FAQPage は入れない(Google が FAQ の表示を一部のサイトに限っているため)。

const PROVIDER = {
  '@type': 'Organization',
  name: 'SiiD',
  url: SITE_URL,
};

const INSTRUCTOR_ID = `${SITE_URL}/#seito-horiguchi`;

// "528,000" → 528000
function toYen(price: string): number {
  return Number(price.replace(/[^0-9]/g, ''));
}

function buildCourses() {
  const { plans } = getCoursePlansData();
  return plans
    // 数字の入った料金があるプランだけ(「要相談」等が price: 0 で出ないように)
    .filter((plan) => plan.price && toYen(plan.price) > 0)
    .map((plan) => {
      // ["Career", "+Full Support"] → "Career + Full Support"
      const name = `${plan.title.join(' ').replace(/\+(?=\S)/g, '+ ')}コース`;
      const subsidized = plan.subsidizedPrice
        ? `条件を満たせば給付金(経済産業省 Reスキル講座)で実質${plan.subsidizedPrice}円から。`
        : '';
      return {
        '@type': 'Course',
        name,
        description: `${plan.description.replace(/。$/, '')}。受講期間12ヶ月のオンラインスクール。${subsidized}`,
        url: absoluteUrl(pages.courses.url),
        provider: PROVIDER,
        inLanguage: 'ja',
        offers: {
          '@type': 'Offer',
          category: 'Paid',
          price: toYen(plan.price as string),
          priceCurrency: 'JPY',
          url: absoluteUrl(pages.courses.url),
        },
        hasCourseInstance: {
          '@type': 'CourseInstance',
          courseMode: 'Online',
          instructor: { '@type': 'Person', '@id': INSTRUCTOR_ID, name: '堀口セイト' },
        },
      };
    });
}

function buildInstructor() {
  return {
    '@type': 'Person',
    '@id': INSTRUCTOR_ID,
    name: '堀口セイト',
    alternateName: ['セイト先生', 'Seito Horiguchi'],
    jobTitle: 'AIプログラミングスクールSiiD 主任講師／合同会社BugFix 代表',
    description:
      '2012年に株式会社LIGに入社し、Webデザイナー・Webエンジニアを経て株式会社LIG Philippinesを立ち上げ、代表・VPoEとして約100人のテックチームに成長させる。2021年に独立し合同会社BugFixを設立。現役エンジニア。YouTube登録者数は約13万人。',
    worksFor: {
      '@type': 'Organization',
      name: '合同会社BugFix',
      url: 'https://bug-fix.org',
    },
    sameAs: [
      'https://www.youtube.com/@webit7652',
      'https://x.com/seito_horiguchi',
      'https://www.tiktok.com/@seito2020',
      'https://github.com/seito-developer',
    ],
  };
}

function buildBooks() {
  return getBooks().map((book) => ({
    '@type': 'Book',
    name: book.title.replace(/[『』\n]/g, ''),
    author: { '@id': INSTRUCTOR_ID },
    publisher: { '@type': 'Organization', name: book.publisher },
    url: book.link,
  }));
}

export default function CourseJsonLd({ withInstructor = false }: { withInstructor?: boolean }) {
  const graph = withInstructor
    ? [...buildCourses(), buildInstructor(), ...buildBooks()]
    : buildCourses();
  const json = { '@context': 'https://schema.org', '@graph': graph };

  return (
    <script
      type="application/ld+json"
      // JSON.stringify の結果だけを埋めるため、外部入力は入らない
      dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }}
    />
  );
}
