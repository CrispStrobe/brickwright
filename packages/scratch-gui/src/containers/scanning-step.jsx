import PropTypes from 'prop-types';
import React from 'react';
import bindAll from 'lodash.bindall';
import ScanningStepComponent from '../components/connection-modal/scanning-step.jsx';
import VM from 'scratch-vm';
import {peripheralEventMatches} from '../lib/peripheral-event.js';

class ScanningStep extends React.Component {
    constructor (props) {
        super(props);
        bindAll(this, [
            'handlePeripheralListUpdate',
            'handlePeripheralScanTimeout',
            'handlePeripheralScanComplete',
            'handleRefresh'
        ]);
        this.state = {
            scanning: true,
            peripheralList: []
        };
    }
    componentDidMount () {
        this._mounted = true;
        this.props.vm.on(
            'PERIPHERAL_LIST_UPDATE', this.handlePeripheralListUpdate);
        this.props.vm.on(
            'PERIPHERAL_SCAN_TIMEOUT', this.handlePeripheralScanTimeout);
        this.props.vm.on(
            'PERIPHERAL_SCAN_COMPLETE', this.handlePeripheralScanComplete);
        // The parent dialog subscribes after this child mounts.
        queueMicrotask(() => {
            if (this._mounted) this.props.onStartScan();
        });
    }
    componentWillUnmount () {
        this._mounted = false;
        this.props.vm.removeListener(
            'PERIPHERAL_LIST_UPDATE', this.handlePeripheralListUpdate);
        this.props.vm.removeListener(
            'PERIPHERAL_SCAN_TIMEOUT', this.handlePeripheralScanTimeout);
        this.props.vm.removeListener(
            'PERIPHERAL_SCAN_COMPLETE', this.handlePeripheralScanComplete);
    }
    handlePeripheralScanTimeout (event) {
        if (!peripheralEventMatches(this.props.extensionId, event)) return;
        this.setState({
            scanning: false,
            peripheralList: []
        });
        this.props.onStopScan();
    }
    handlePeripheralScanComplete (event) {
        if (!peripheralEventMatches(this.props.extensionId, event)) return;
        this.setState({scanning: false});
    }
    handlePeripheralListUpdate (newList, event) {
        if (!peripheralEventMatches(this.props.extensionId, event)) return;
        // TODO: sort peripherals by signal strength? so they don't jump around
        const peripheralArray = Object.keys(newList).map(id =>
            newList[id]
        );
        this.setState({peripheralList: peripheralArray});
    }
    handleRefresh () {
        this.setState({
            scanning: true,
            peripheralList: []
        }, () => {
            if (this._mounted) this.props.onStartScan();
        });
    }
    render () {
        return (
            <ScanningStepComponent
                connectionSmallIconURL={this.props.connectionSmallIconURL}
                peripheralList={this.state.peripheralList}
                phase={this.state.phase}
                scanning={this.state.scanning}
                title={this.props.extensionId}
                onConnected={this.props.onConnected}
                onConnecting={this.props.onConnecting}
                onRefresh={this.handleRefresh}
                onUpdatePeripheral={this.props.onUpdatePeripheral}
            />
        );
    }
}

ScanningStep.propTypes = {
    connectionSmallIconURL: PropTypes.string,
    extensionId: PropTypes.string.isRequired,
    onConnected: PropTypes.func.isRequired,
    onConnecting: PropTypes.func.isRequired,
    onStartScan: PropTypes.func.isRequired,
    onStopScan: PropTypes.func.isRequired,
    onUpdatePeripheral: PropTypes.func,
    vm: PropTypes.instanceOf(VM).isRequired
};

export default ScanningStep;
