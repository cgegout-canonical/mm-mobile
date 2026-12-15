// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import {act, fireEvent, within} from '@testing-library/react-native';
import React from 'react';
import {DeviceEventEmitter} from 'react-native';

import {Events, Navigation, Screens} from '@constants';
import {renderWithIntl} from '@test/intl-test-helper';

import TabBar from './index';

import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';

jest.mock('./account', () => 'AccountAvatar');

const routes = ['index', Screens.CHANNEL_LIST, Screens.SEARCH, Screens.MENTIONS, Screens.CHANNELS, Screens.SAVED_MESSAGES, Screens.ACCOUNT].map((name) => ({
    name, key: name + '-key',
}));

function makeProps(focused: string = Screens.CHANNEL_LIST) {
    const emit = jest.fn().mockReturnValue({defaultPrevented: false});
    const navigate = jest.fn();
    const props = {
        state: {routes, index: routes.findIndex((route) => route.name === focused)},
        descriptors: Object.fromEntries(routes.map(({key}) => [key, {options: {}}])),
        navigation: {emit, navigate},
    } as unknown as BottomTabBarProps;
    return {props, emit, navigate};
}

it('shows three equally sized icon-only tabs with accessible destination names', () => {
    const {props} = makeProps(Screens.CHANNELS);
    const screen = renderWithIntl(<TabBar {...props}/>);
    expect(screen.getAllByRole('tab').map((tab) => tab.props.accessibilityLabel)).toEqual(['Home', 'Channels', 'Profile']);
    const activeTab = screen.getByRole('tab', {name: 'Channels', selected: true});
    expect(within(activeTab).getByTestId('tab_bar.active_indicator')).toHaveStyle({backgroundColor: '#E95420', top: 0});
    expect(screen.getAllByTestId('tab_bar.active_indicator')).toHaveLength(1);
    for (const [tab, title] of [[Screens.CHANNEL_LIST, 'Home'], [Screens.CHANNELS, 'Channels'], [Screens.ACCOUNT, 'Profile']]) {
        expect(screen.queryByText(title)).toBeNull();
        expect(screen.getByTestId(`tab_bar.${tab}.icon`)).toHaveStyle({width: 32, height: 32, alignItems: 'center', justifyContent: 'center'});
        expect(screen.getByRole('tab', {name: title})).toHaveStyle({flex: 1, minHeight: 64});
    }
    expect(screen.queryByText('Search')).toBeNull();
    expect(screen.queryByText('Saved')).toBeNull();
});

it('addresses the real navigator route even when hidden routes precede it', () => {
    const {props, emit, navigate} = makeProps();
    const screen = renderWithIntl(<TabBar {...props}/>);
    fireEvent.press(screen.getByRole('tab', {name: 'Profile'}));
    expect(emit).toHaveBeenCalledWith({type: 'tabPress', target: 'account-key', canPreventDefault: true});
    expect(navigate).toHaveBeenCalledWith({name: Screens.ACCOUNT, params: {direction: 'right'}, merge: false});
    fireEvent.press(screen.getByRole('tab', {name: 'Channels'}));
    expect(navigate).toHaveBeenCalledWith({name: Screens.CHANNELS, params: {direction: 'right'}, merge: false});
    fireEvent.press(screen.getByRole('tab', {name: 'Home'}));
    expect(navigate).toHaveBeenCalledTimes(2);
});

it('respects cancelled tab presses and the search keyboard visibility event', () => {
    const {props, emit, navigate} = makeProps();
    emit.mockReturnValue({defaultPrevented: true});
    const screen = renderWithIntl(<TabBar {...props}/>);
    fireEvent.press(screen.getByRole('tab', {name: 'Channels'}));
    expect(navigate).not.toHaveBeenCalled();
    act(() => DeviceEventEmitter.emit(Events.TAB_BAR_VISIBLE, false));
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    act(() => DeviceEventEmitter.emit(Events.TAB_BAR_VISIBLE, true));
    expect(screen.getAllByRole('tab')).toHaveLength(3);
});

it.each([Screens.SEARCH, Screens.MENTIONS, Screens.SAVED_MESSAGES])('keeps %s internally navigable', (name) => {
    const {props, navigate} = makeProps();
    renderWithIntl(<TabBar {...props}/>);
    act(() => DeviceEventEmitter.emit(Navigation.NAVIGATE_TO_TAB, {screen: name, params: {source: 'profile'}}));
    expect(navigate).toHaveBeenCalledWith({name, params: {direction: 'right', source: 'profile'}, merge: false});
});
