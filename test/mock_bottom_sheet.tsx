// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import React from 'react';

// Present the sheet content and footer together without running native layout animations.
export default function MockBottomSheet({children, footerComponent: Footer}: {
    children: React.ReactNode;
    footerComponent?: React.ComponentType;
}) {
    return <>{children}{Footer && <Footer/>}</>;
}
