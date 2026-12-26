import { Metadata } from 'next';

import CareerPath from '@/components/CareerPath/CareerPath';
import Comparison from '@/components/Comparison/Comparison';
import Cource from '@/components/Cource/Cource';
import CourseJsonLd from '@/components/CourseJsonLd/CourseJsonLd';
import FadeInOnScroll from '@/components/FadeInOnScroll/FadeInOnScroll';
import Faq from '@/components/Faq/Faq';
import GenerativeAi from '@/components/GenerativeAi/GenerativeAi';
import Header from '@/components/Header/Header';
import Hero from '@/components/Hero/Hero';
import JsonLd from '@/components/JsonLd/JsonLd';
import Message from '@/components/Message/Message';
import News from '@/components/News/News';
import Opening from '@/components/Opening/Opening';
import Reason from '@/components/Reason/Reason';
import ReskillBanner from '@/components/ReskillBanner/ReskillBanner';
import Supporter from '@/components/Supporter/Supporter';
import { buildPageMetadata, pages } from '@/constants/meta';
import { getNews } from '@/lib/getNews';

import styles from './Home.module.css';
// title は pages.index.metaTitle を使う(Issue #96)
export const metadata: Metadata = buildPageMetadata(pages.index);

// News（microCMS）の再検証間隔。getNews() 内の fetch にも同じ値を指定しているが、
// 環境変数未設定などで fetch 自体が実行されないとページが完全な静的扱いになり、
// 二度と再生成されなくなる（Issue #55）。ルート単位でも明示して ISR を保証する。
export const revalidate = 600;

export default async function Home() {
  const news = await getNews();

  return (
    <>
      <Opening />
      <FadeInOnScroll />
      <JsonLd />
      <CourseJsonLd withInstructor />
      <div className={styles.Home}>
        <Header />
        <div className={styles.Home__Hero}>
          <Hero news={news} />
        </div>

        <div className={styles.Home__Contents}>
          <div className={styles.Home__News}>
            <News posts={news} />
          </div>
          <div className={styles.Home__ReskillBanner}>
            <ReskillBanner />
          </div>
          <div className={styles.Home__Message}>
            <Message />
          </div>
          <div className={`${styles.Home__Comparison} fade-in-scroll`}>
            <Comparison />
          </div>
          <div className={styles.Home__Reason}>
            <Reason />
          </div>
          <div className={styles.Home__GenerativeAi}>
            <GenerativeAi />
          </div>
          <div className={styles.Home__Supporter}>
            <Supporter />
          </div>
          <div className={`${styles.Home__Cource} fade-in-scroll`}>
            <Cource />
          </div>
          <div className={styles.Home__CareerPath}>
            <CareerPath />
          </div>
          <div className={styles.Home__Faq}>
            <Faq />
          </div>
        </div>
      </div>
    </>
  );
}
