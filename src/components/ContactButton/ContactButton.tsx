import React from 'react';

import Link from 'next/link';

import styles from './ContactButton.module.css';

export default function ContactButton({ modifier }: { modifier?: string }) {
  return (
    <Link className={`${styles.ContactButton} ${modifier ? styles[modifier] : ''}`} href="/counseling">
      <span className={styles.ContactButton__En}>{'\<\/ CONTACT \>'}</span>
      <span className={styles.ContactButton__Jp}>
            無料カウンセリング<br />
            に申し込む
      </span>
    </Link>
  );
}

