import React from 'react';
import { Talks } from './DhammaPlayer.jsx';
import BookShelf from './BookShelf.jsx';

export default function DhammaSearch({ t, my, saveReading, onPreview, onRecordListening, initialSection = 'books' }) {
  if (initialSection === 'talks') return <Talks my={my} onPreview={onPreview} onRecord={onRecordListening} />;
  return <BookShelf my={my} saveReading={saveReading} />;
}
