// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {act, renderHook} from '@testing-library/react-native';

import ViewConstants from '@constants/view';

import * as DeviceFunctions from './device';
import {useCollapsibleHeader} from './header';

const HEADER_OFFSET = ViewConstants.LARGE_HEADER_TITLE_HEIGHT + ViewConstants.SUBTITLE_HEIGHT;
const PHONE_LARGE_HEIGHT = ViewConstants.DEFAULT_HEADER_HEIGHT + HEADER_OFFSET;
const TABLET_LARGE_HEIGHT = ViewConstants.TABLET_HEADER_HEIGHT + HEADER_OFFSET;

describe('useCollapsibleHeader', () => {
    afterEach(() => jest.restoreAllMocks());

    const commonHookResponse = {
        largeHeight: PHONE_LARGE_HEIGHT,
        scrollRef: expect.any(Function),
        scrollValue: expect.objectContaining({value: 0}),
        onScroll: expect.any(Object),
        hideHeader: expect.any(Function),
        lockValue: 0,
        unlock: expect.any(Function),
        headerOffset: HEADER_OFFSET,
        scrollEnabled: expect.objectContaining({value: true}),
        setAutoScroll: expect.any(Function),
    };

    it('should return the correct values with isLargeTitle is true', () => {
        const {result} = renderHook(() => useCollapsibleHeader(true));

        expect(result.current).toEqual({
            defaultHeight: ViewConstants.DEFAULT_HEADER_HEIGHT,
            scrollPaddingTop: PHONE_LARGE_HEIGHT,
            headerHeight: expect.objectContaining({
                value: PHONE_LARGE_HEIGHT,
            }),
            ...commonHookResponse,
        });
    });

    it('should return the correct values with isLargeTitle is false', () => {
        const {result} = renderHook(() => useCollapsibleHeader(false));

        expect(result.current).toEqual({
            defaultHeight: ViewConstants.DEFAULT_HEADER_HEIGHT,
            scrollPaddingTop: ViewConstants.DEFAULT_HEADER_HEIGHT,
            headerHeight: expect.objectContaining({
                value: ViewConstants.DEFAULT_HEADER_HEIGHT,
            }),
            ...commonHookResponse,
        });
    });

    it('should return the correct values with isLargeTitle is true, and on a tablet', () => {
        jest.spyOn(DeviceFunctions, 'useIsTablet').mockReturnValue(true);

        const {result} = renderHook(() => useCollapsibleHeader(true));

        expect(result.current).toEqual({
            defaultHeight: ViewConstants.TABLET_HEADER_HEIGHT,
            scrollPaddingTop: TABLET_LARGE_HEIGHT,
            headerHeight: expect.objectContaining({
                value: TABLET_LARGE_HEIGHT,
            }),
            ...commonHookResponse,
            largeHeight: TABLET_LARGE_HEIGHT,
        });
    });

    it('should change the lock value when hideHeader is called', () => {
        const {result} = renderHook(() => useCollapsibleHeader(true));

        expect(result.current.lockValue).toBe(0);

        act(() => result.current.hideHeader(true));

        expect(result.current.lockValue).toBe(ViewConstants.DEFAULT_HEADER_HEIGHT);
    });

    it('should reset the lockValue when unlock is called', () => {
        const {result} = renderHook(() => useCollapsibleHeader(true));

        act(() => result.current.hideHeader(true));

        expect(result.current.lockValue).toBe(ViewConstants.DEFAULT_HEADER_HEIGHT);

        act(() => result.current.unlock());

        expect(result.current.lockValue).toBe(0);
    });
});
