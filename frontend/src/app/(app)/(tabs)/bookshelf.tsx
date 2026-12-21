import React from 'react';

import { TabPlaceholder } from '@/components/TabPlaceholder';

export default function BookshelfScreen() {
  return (
    <TabPlaceholder
      title="书架"
      subtitle="后续接入：想读 / 在读 / 已读与阅读进度。"
      icon="bookshelf"
    />
  );
}
